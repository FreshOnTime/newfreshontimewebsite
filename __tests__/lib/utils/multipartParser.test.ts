import type { NextRequest } from 'next/server';
import {
  parseMultipartForm,
  generateUniqueFileName,
  validateImageFile,
  type FileUpload,
} from '@/lib/utils/multipartParser';

const encoder = new TextEncoder();

function concat(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return merged;
}

interface Part {
  headers: string;
  body: string | Uint8Array;
}

function multipartBody(
  boundary: string,
  parts: Part[],
  closing = true
): Uint8Array {
  const chunks: Uint8Array[] = [];
  for (const part of parts) {
    chunks.push(encoder.encode(`--${boundary}\r\n${part.headers}\r\n\r\n`));
    chunks.push(
      typeof part.body === 'string' ? encoder.encode(part.body) : part.body
    );
    chunks.push(encoder.encode('\r\n'));
  }
  if (closing) {
    chunks.push(encoder.encode(`--${boundary}--\r\n`));
  }
  return concat(chunks);
}

function makeRequest(contentType: string | null, body: Uint8Array): NextRequest {
  return {
    headers: {
      get: (name: string) => (name.toLowerCase() === 'content-type' ? contentType : null),
    },
    arrayBuffer: async () => {
      const copy = new Uint8Array(body.length);
      copy.set(body);
      return copy.buffer;
    },
  } as unknown as NextRequest;
}

const filePart: Part = {
  headers:
    'Content-Disposition: form-data; name="image"; filename="photo.png"\r\nContent-Type: image/png',
  body: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x00, 0x01, 0x02, 0xff]),
};

describe('parseMultipartForm validation', () => {
  it.each([null, 'application/json', 'application/x-www-form-urlencoded'])(
    'rejects a non-multipart Content-Type (%s)',
    async (contentType) => {
      await expect(
        parseMultipartForm(makeRequest(contentType, encoder.encode('{}')))
      ).rejects.toThrow('Content-Type must be multipart/form-data');
    }
  );

  it('rejects multipart requests without a boundary', async () => {
    await expect(
      parseMultipartForm(makeRequest('multipart/form-data', encoder.encode('')))
    ).rejects.toThrow('No boundary found in Content-Type header');
  });
});

describe('parseMultipartForm parsing', () => {
  it('parses text fields and file uploads from a valid body', async () => {
    const boundary = '----FreshPickBoundary';
    const body = multipartBody(boundary, [
      { headers: 'Content-Disposition: form-data; name="title"', body: 'Farm box' },
      { headers: 'Content-Disposition: form-data; name="quantity"', body: '2' },
      filePart,
    ]);

    const fields = await parseMultipartForm(
      makeRequest(`multipart/form-data; boundary=${boundary}`, body)
    );

    expect(fields.title).toBe('Farm box');
    expect(fields.quantity).toBe('2');

    const image = fields.image as FileUpload;
    expect(image).toMatchObject({
      name: 'image',
      filename: 'photo.png',
      type: 'image/png',
      size: 8,
    });
    expect(image.buffer.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0x01, 0x02, 0xff]))).toBe(
      true
    );
  });

  it('defaults a field without a Content-Type header to text/plain', async () => {
    const boundary = 'plain-boundary';
    const body = multipartBody(boundary, [
      {
        headers: 'Content-Disposition: form-data; name="notes"; filename="notes.txt"',
        body: 'hello',
      },
    ]);

    const fields = await parseMultipartForm(
      makeRequest(`multipart/form-data; boundary=${boundary}`, body)
    );

    expect(fields.notes).toMatchObject({ filename: 'notes.txt', type: 'text/plain', size: 5 });
  });

  it('parses an empty text field', async () => {
    const boundary = 'empty-field-boundary';
    const body = multipartBody(boundary, [
      { headers: 'Content-Disposition: form-data; name="empty"', body: '' },
    ]);

    const fields = await parseMultipartForm(
      makeRequest(`multipart/form-data; boundary=${boundary}`, body)
    );

    expect(fields.empty).toBe('');
  });

  it('returns an empty object when the body contains no matching boundary', async () => {
    const fields = await parseMultipartForm(
      makeRequest('multipart/form-data; boundary=expected', encoder.encode('not a multipart body'))
    );

    expect(fields).toEqual({});
  });

  it('returns an empty object when the body uses a different boundary than the header', async () => {
    const body = multipartBody('actual', [
      { headers: 'Content-Disposition: form-data; name="title"', body: 'ignored' },
    ]);

    const fields = await parseMultipartForm(
      makeRequest('multipart/form-data; boundary=declared', body)
    );

    expect(fields).toEqual({});
  });

  it('skips a part with malformed headers but keeps later valid parts', async () => {
    const boundary = 'malformed-part-boundary';
    const body = multipartBody(boundary, [
      { headers: 'X-Not-Disposition: form-data; name="ignored"', body: 'ignored' },
      { headers: 'Content-Disposition: form-data; name="title"', body: 'kept' },
    ]);

    const fields = await parseMultipartForm(
      makeRequest(`multipart/form-data; boundary=${boundary}`, body)
    );

    expect(fields).toEqual({ title: 'kept' });
  });

  it('returns an empty object for a boundary with no headers or content', async () => {
    const fields = await parseMultipartForm(
      makeRequest('multipart/form-data; boundary=lonely', encoder.encode('--lonely--\r\n'))
    );

    expect(fields).toEqual({});
  });

  it('accepts additional Content-Type parameters before the boundary', async () => {
    const boundary = 'param-boundary';
    const body = multipartBody(boundary, [
      { headers: 'Content-Disposition: form-data; name="title"', body: 'works' },
    ]);

    const fields = await parseMultipartForm(
      makeRequest(`multipart/form-data; charset=utf-8; boundary=${boundary}`, body)
    );

    expect(fields.title).toBe('works');
  });
});

describe('validateImageFile', () => {
  const file = (overrides: Partial<FileUpload> = {}): FileUpload => ({
    name: 'image',
    filename: 'photo.png',
    type: 'image/png',
    buffer: Buffer.alloc(10),
    size: 10,
    ...overrides,
  });

  it.each(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif'])(
    'accepts the allowed type %s',
    (type) => {
      expect(() => validateImageFile(file({ type }))).not.toThrow();
    }
  );

  it.each(['image/gif', 'image/svg+xml', 'application/pdf', 'text/plain', ''])(
    'rejects the disallowed type %s',
    (type) => {
      expect(() => validateImageFile(file({ type }))).toThrow(
        'Invalid file type. Only JPEG, PNG, WebP, and AVIF images are allowed.'
      );
    }
  );

  it('accepts a file exactly at the 4MB limit', () => {
    expect(() => validateImageFile(file({ size: 4 * 1024 * 1024 }))).not.toThrow();
  });

  it('rejects a file over the 4MB limit', () => {
    expect(() => validateImageFile(file({ size: 4 * 1024 * 1024 + 1 }))).toThrow(
      'File size too large. Maximum size is 4MB.'
    );
  });

  it('rejects a file without a filename', () => {
    expect(() => validateImageFile(file({ filename: '' }))).toThrow('Filename is required.');
  });
});

describe('generateUniqueFileName', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('prefixes the original extension with a timestamp and random component', () => {
    jest.spyOn(Date, 'now').mockReturnValue(1700000000000);
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
    const random = (0.5).toString(36).substring(2, 15);

    expect(generateUniqueFileName('photo.PNG')).toBe(`1700000000000-${random}.PNG`);
  });

  it('keeps only the final extension of a multi-dot filename', () => {
    jest.spyOn(Date, 'now').mockReturnValue(123);
    jest.spyOn(Math, 'random').mockReturnValue(0.25);
    const random = (0.25).toString(36).substring(2, 15);

    expect(generateUniqueFileName('archive.tar.gz')).toBe(`123-${random}.gz`);
  });
});
