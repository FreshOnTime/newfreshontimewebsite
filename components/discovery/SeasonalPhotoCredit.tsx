import type {SeasonalMedia} from '@/lib/seasonalMedia';
export function SeasonalPhotoCredit({media}:{media:SeasonalMedia}){
 return <span className="fp-seasonal-image-credit">Editorial image: <a href={media.source} target="_blank" rel="noopener noreferrer">{media.author}</a> · <a href={media.licenseUrl} target="_blank" rel="noopener noreferrer">{media.license}</a> · Display crop. Not a current supplier offer.</span>;
}
