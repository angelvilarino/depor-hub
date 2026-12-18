from pathlib import Path

import yaml

WORKFLOWS = Path(__file__).resolve().parents[2] / ".github" / "workflows"

WRITERS = ("data-refresh.yml",)


def load(name: str) -> dict:
    data = yaml.safe_load((WORKFLOWS / name).read_text(encoding="utf-8"))
    # PyYAML interpreta `on` como booleano (YAML 1.1); GitHub lo trata como clave.
    if True in data and "on" not in data:
        data["on"] = data.pop(True)
    return data


def steps(workflow: dict, job: str) -> list[dict]:
    return workflow["jobs"][job]["steps"]


def runs(workflow: dict, job: str) -> str:
    return "\n".join(str(step.get("run", "")) for step in steps(workflow, job))


def step(workflow: dict, job: str, step_id: str) -> dict:
    return next(item for item in steps(workflow, job) if item.get("id") == step_id)


def test_only_the_essential_workflows_exist():
    assert {path.name for path in WORKFLOWS.glob("*.yml")} == {
        "ci.yml",
        "data-matchday.yml",
        "data-refresh.yml",
        "enrich.yml",
        "health.yml",
        "publish.yml",
    }


def test_every_writer_shares_one_lock_and_one_reusable_deploy():
    for name in WRITERS:
        workflow = load(name)
        assert workflow["concurrency"]["group"] == "main-write"
        assert workflow["concurrency"]["cancel-in-progress"] is False
        # El llamante debe conceder los permisos que pide `publish.yml`; si no,
        # GitHub falla el run al arrancar con `startup_failure`.
        assert workflow["permissions"]["pages"] == "write"
        assert workflow["permissions"]["id-token"] == "write"
        deploy = workflow["jobs"]["deploy"]
        assert deploy["needs"] == "refresh"
        assert deploy["if"] == "needs.refresh.outputs.changed == 'true'"
        assert deploy["uses"] == "./.github/workflows/publish.yml"
        assert "runs-on" not in deploy
        assert "steps" not in deploy


def test_publish_is_the_single_definition_of_the_pages_deploy():
    workflow = load("publish.yml")
    assert "workflow_call" in workflow["on"]
    assert workflow["permissions"]["pages"] == "write"
    assert workflow["permissions"]["id-token"] == "write"
    assert workflow["concurrency"]["group"] == "pages-deploy"
    assert workflow["concurrency"]["cancel-in-progress"] is False
    deploy = workflow["jobs"]["deploy"]["steps"]
    checkout = next(item for item in deploy if str(item.get("uses", "")).startswith("actions/checkout"))
    assert checkout["with"]["ref"] == "main"
    upload = next(
        item
        for item in deploy
        if str(item.get("uses", "")).startswith("actions/upload-pages-artifact")
    )
    assert upload["with"]["path"] == "data/public"
    assert any(str(item.get("uses", "")).startswith("actions/deploy-pages") for item in deploy)
    # El artefacto puede tardar en ser visible; hay un reintento explícito.
    first = step(workflow, "deploy", "deploy")
    assert first["continue-on-error"] is True
    retry = step(workflow, "deploy", "deploy-retry")
    assert retry["if"] == "steps.deploy.outcome == 'failure'"
    assert str(retry["uses"]).startswith("actions/deploy-pages")


def test_all_writers_rebase_before_push_and_validate_before_commit():
    for name in WRITERS:
        workflow = load(name)
        body = runs(workflow, "refresh")
        assert "git pull --rebase" in body
        assert "git rebase --abort" in body
        assert "git push origin HEAD:main" in body
        assert "attempt in 1 2 3 4 5" in body
        assert "cli validate --data data/public/v1" in body
        assert workflow["jobs"]["refresh"]["timeout-minutes"] > 0


def test_data_refresh_runs_every_two_hours_and_groups_all_automatic_data_jobs():
    workflow = load("data-refresh.yml")
    crons = [entry["cron"] for entry in workflow["on"]["schedule"]]
    assert crons == ["0 1-23/2 * * *", "0 0 * * 1"]
    body = runs(workflow, "refresh")
    assert "ingest --if-due" in body
    assert "cli snapshots" in body
    assert "match-details --strict" in body
    assert "cli news" in body
    assert "cli rivals" in body
    assert "enrich --only-matches" in body
    assert "cli validate --data data/public/v1" in body

    # PIPE-11: snapshots y fichas de partido solo cuando la ingesta ha hecho una
    # pasada real. Si `--if-due` sale pronto, no hay nada nuevo que congelar.
    snapshots = next(item for item in steps(workflow, "refresh") if "snapshots" in str(item.get("run", "")))
    assert snapshots["if"] == "steps.ingest.outputs.refreshed == 'true'"
    details = step(workflow, "refresh", "match-details")
    assert details["if"] == "steps.ingest.outputs.refreshed == 'true'"

    # La validación completa solo si hay algo que publicar; CI valida siempre.
    validate = next(
        item
        for item in steps(workflow, "refresh")
        if "cli validate" in str(item.get("run", ""))
    )
    assert validate["if"] == "steps.dirty.outputs.changed == 'true'"

    # Rivals y stats solo en la pasada semanal del lunes o si se pide a mano.
    weekly = "github.event.schedule == '0 0 * * 1' || inputs.weekly == true"
    rivals = next(item for item in steps(workflow, "refresh") if "cli rivals" in str(item.get("run", "")))
    stats = next(item for item in steps(workflow, "refresh") if "enrich --only-matches" in str(item.get("run", "")))
    assert rivals["if"] == weekly
    assert stats["if"] == weekly

    # Las noticias se omiten en los disparos del supervisor de partido.
    news = next(item for item in steps(workflow, "refresh") if "cli news" in str(item.get("run", "")))
    assert news["if"] == "inputs.matchday != true"

    paths = [
        item["with"]["path"]
        for item in steps(workflow, "refresh")
        if str(item.get("uses", "")).startswith("actions/cache")
    ]
    assert "data/raw/news" in paths
    assert "data/raw/enrich" in paths
    assert "data/raw/enrich/h2h" in paths

    # El smoke vive dentro del mismo workflow y solo corre si hubo deploy.
    smoke = workflow["jobs"]["smoke"]
    assert smoke["needs"] == ["refresh", "deploy"]
    assert "needs.deploy.result == 'success'" in smoke["if"]
    assert "cli smoke" in runs(workflow, "smoke")
    assert "angelvilarino.github.io/depor-hub" in runs(workflow, "smoke")

    # PIPE-08: el club es estático y se publica a mano; ningún workflow lo toca.
    assert "cli club" not in body
    assert "club-images" not in body


def test_data_refresh_makes_source_failures_visible_without_blocking_publish():
    workflow = load("data-refresh.yml")
    details = step(workflow, "refresh", "match-details")
    assert details["continue-on-error"] is True
    assert "match-details --strict" in str(details["run"])
    outputs = workflow["jobs"]["refresh"]["outputs"]
    assert outputs["bdfutbol"] == "${{ steps.match-details.outcome }}"
    assert outputs["stats"] == "${{ steps.stats.outcome }}"
    assert outputs["rivals"] == "${{ steps.rivals.outcome }}"
    assert outputs["news"] == "${{ steps.news.outcome }}"
    # Las fuentes semanales y las noticias no bloquean los datos deportivos.
    for step_id in ("stats", "rivals", "news"):
        assert step(workflow, "refresh", step_id)["continue-on-error"] is True
    alert = workflow["jobs"]["source-alert"]
    assert alert["needs"] == "refresh"
    for output in ("bdfutbol", "stats", "rivals", "news"):
        assert f"needs.refresh.outputs.{output} == 'failure'" in alert["if"]
    # El deploy solo depende de refresh: el rojo de una fuente no impide publicar.
    assert workflow["jobs"]["deploy"]["needs"] == "refresh"


def test_matchday_supervisor_dispatches_data_refresh_every_ten_minutes():
    workflow = load("data-matchday.yml")
    crons = [entry["cron"] for entry in workflow["on"]["schedule"]]
    assert crons == ["0 9-21/2 * * *"]
    # Necesita `actions: write` para lanzar `data-refresh.yml`; no escribe main.
    assert workflow["permissions"]["actions"] == "write"
    assert workflow["permissions"]["contents"] == "read"

    plan = step(workflow, "supervise", "plan")
    assert "matchday-plan" in str(plan["run"])
    body = runs(workflow, "supervise")
    assert "gh workflow run data-refresh.yml --ref main -f matchday=true" in body
    assert "sleep 600" in body

    # El supervisor no publica: reutiliza `publish.yml` vía `data-refresh.yml`.
    assert "deploy" not in workflow["jobs"]
    assert workflow["concurrency"]["group"] == "matchday-supervisor"
    assert workflow["concurrency"]["cancel-in-progress"] is False


def test_health_runs_once_a_day_and_fails_when_the_light_is_red():
    workflow = load("health.yml")
    crons = [entry["cron"] for entry in workflow["on"]["schedule"]]
    assert crons == ["0 7 * * *"]
    assert workflow["concurrency"]["group"] == "status-publish"
    assert workflow["permissions"]["contents"] == "write"
    assert workflow["permissions"]["actions"] == "read"
    body = runs(workflow, "status")
    assert "cli status" in body
    assert "--soft" in body
    assert "--runs-dir" in body
    assert "actions/workflows/" in body
    assert "per_page=20" in body
    # El semáforo refleja `main`; un PR de Dependabot en rojo no lo apaga.
    assert "branch=main" in body
    # Solo se consultan los workflows que siguen existiendo.
    for old in ("news-refresh.yml", "rivals-refresh.yml", "squad-stats.yml"):
        assert old not in body
    assert "data-refresh.yml" in body
    assert "health.yml" in body
    assert "ci.yml" in body
    assert "HEAD:status" in body
    assert "deploy-pages" not in body
    # Publica primero y después refleja el rojo en el propio run (PIPE-12).
    assert '"$ok" != "true"' in body
    assert "::error::" in body
    assert "exit 1" in body
