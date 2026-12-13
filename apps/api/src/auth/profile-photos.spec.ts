import { imageType, photoUrl } from './profile-photos';

describe('photoUrl', () => {
  it("takes Google's photo host and asks for a bigger size", () => {
    expect(photoUrl('https://lh3.googleusercontent.com/a/abc=s96-c')?.toString()).toBe(
      'https://lh3.googleusercontent.com/a/abc=s400-c',
    );
    expect(photoUrl('https://lh3.googleusercontent.com/a/abc')?.toString()).toBe(
      'https://lh3.googleusercontent.com/a/abc',
    );
  });

  it('never goes anywhere else', () => {
    expect(photoUrl('http://lh3.googleusercontent.com/a/abc')).toBeUndefined();
    expect(photoUrl('https://evil.example/a.jpg')).toBeUndefined();
    expect(photoUrl('https://googleusercontent.com.evil.example/a')).toBeUndefined();
    expect(photoUrl('https://169.254.169.254/latest')).toBeUndefined();
    expect(photoUrl('not a url')).toBeUndefined();
  });
});

describe('imageType', () => {
  it('knows JPEG and PNG by their first bytes', () => {
    expect(imageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(imageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]))).toBe(
      'image/png',
    );
    expect(imageType(Buffer.from('<svg/>'))).toBeUndefined();
  });
});
