import Image from 'next/image';

/** The wide picture under an article's title. Nothing at all when there is no picture that fits. */
export default function ArticlePhoto({ photo }: { photo?: { src: string; alt: string } }) {
  if (!photo) return null;
  return <div className="fp26-article-photo"><Image src={photo.src} alt={photo.alt} fill priority sizes="(max-width:760px) 100vw, 1480px" /></div>;
}
