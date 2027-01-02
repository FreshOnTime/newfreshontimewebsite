import { privateClaimPhotos } from '@/lib/privateClaimPhotos';

const mockQuery = jest.fn();
jest.mock('@/lib/prisma', () => ({ $queryRaw: (...args: unknown[]) => mockQuery(...args) }));

beforeEach(() => { mockQuery.mockReset(); });

test('no link means no photo query', async () => {
  expect(await privateClaimPhotos('place', null)).toEqual([]);
  expect(mockQuery).not.toHaveBeenCalled();
});

test('scope photos to the current invitation, keep cover first and omit internal fields', async () => {
  mockQuery.mockResolvedValue(['cover', 'room'].map(alt => ({ alt, webp: Uint8Array.of(1, 2, 3), source_note: 'private' })));
  expect(await privateClaimPhotos('place', 'invitation')).toEqual([
    { alt: 'cover', src: 'data:image/webp;base64,AQID' },
    { alt: 'room', src: 'data:image/webp;base64,AQID' },
  ]);
  const [sql, id, link] = mockQuery.mock.calls[0];
  expect([id, link]).toEqual(['place', 'invitation']);
  expect(sql.join('?')).toContain('p.id = ? AND p."claimLinkId" = ?');
  expect(sql.join('?')).toContain('ORDER BY photo.position');
});

test('claims still load without the optional photo schema', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    mockQuery.mockRejectedValue(new Error('missing schema'));
    expect(await privateClaimPhotos('place', 'invitation')).toEqual([]);
    expect(warn).toHaveBeenCalled();
  } finally {
    warn.mockRestore();
  }
});
