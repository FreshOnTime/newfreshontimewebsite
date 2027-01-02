import prisma from '@/lib/prisma';

type Row = { alt: string; webp: Uint8Array };

/** Only called by the signed, dynamic owner preview. Never add to public listing selects. */
export async function privateClaimPhotos(id: string, linkId: string | null) {
  if (!linkId) return [];
  try {
    const rows = await prisma.$queryRaw<Row[]>`
      SELECT photo.alt, photo.webp
      FROM freshpick_private.claim_photos photo
      JOIN public.discovery_prospects p ON p.id = photo.prospect_id
      WHERE p.id = ${id} AND p."claimLinkId" = ${linkId}
        AND p."canonicalSupplierId" IS NULL AND p."ownerResponse" IS DISTINCT FROM 'declined'
      ORDER BY photo.position LIMIT 9`;
    return rows.map(({ alt, webp }) => ({
      alt, src: 'data:image/webp;base64,' + Buffer.from(webp).toString('base64'),
    }));
  } catch {
    // Claims must still work on installations without the optional private media schema.
    console.warn('Private claim photos unavailable. Using listing artwork.');
    return [];
  }
}
