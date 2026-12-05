import { collectImageCredits } from '@/features/credits/logic';

describe('créditos de imagen automáticos', () => {
  it('recoge fotos anidadas y deduplica por autor y ficha original', () => {
    const documents = [
      {
        stadium: {
          gallery: [
            {
              url: 'https://img.example/1.jpg',
              kind: 'photo',
              credit: '© RC Deportivo',
              sourceUrl: 'https://club.example/estadio',
              license: 'Uso editorial',
            },
          ],
        },
        museum: {
          media: [
            {
              url: 'https://img.example/2.jpg',
              kind: 'photo',
              author: 'Borja Vilas',
              license: 'CC BY 2.0',
              licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
              sourceUrl: 'https://commons.example/file',
            },
          ],
        },
      },
      {
        players: [
          {
            photos: [
              {
                url: 'https://img.example/3.jpg',
                author: 'Borja Vilas',
                license: 'CC BY 2.0',
                sourceUrl: 'https://commons.example/file',
              },
            ],
          },
        ],
      },
    ];

    const credits = collectImageCredits(documents);
    expect(credits).toHaveLength(2);
    expect(new Set(credits.map((credit) => credit.author ?? credit.credit))).toEqual(
      new Set(['Borja Vilas', '© RC Deportivo']),
    );
    const commons = credits.find((credit) => credit.author === 'Borja Vilas')!;
    const club = credits.find((credit) => credit.credit === '© RC Deportivo')!;
    expect(commons?.licenseUrl).toBe('https://creativecommons.org/licenses/by/2.0/');
    expect(club?.sourceUrl).toBe('https://club.example/estadio');
  });

  it('ignora vídeos y objetos sin atribución', () => {
    expect(
      collectImageCredits([
        { media: [{ url: 'https://img.example/v.jpg', kind: 'video', credit: 'X' }] },
        { crests: [{ url: 'https://img.example/crest.png' }] },
      ]),
    ).toEqual([]);
  });
});
