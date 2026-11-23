/**
 * Columnas de las rejillas editoriales del Club (patrocinadores y junta).
 *
 * A partir de 2× de escala tipográfica el nombre y el cargo dejan de caber con
 * holgura en dos columnas; en pantallas muy estrechas se usa una sola columna
 * aunque la escala sea normal. Es una función pura para poder probar el umbral.
 */
export function gridColumns(fontScale: number, width: number): 1 | 2 {
  return fontScale >= 2 || width < 360 ? 1 : 2;
}
