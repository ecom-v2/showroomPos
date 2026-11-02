import baseUrl from '../Components/services/baseUrl';

/** Uploaded files are stored either as a path relative to the API or as a full URL; never prefix a full URL. */
export const fileUrl = (path) => {
  if (!path) return '';
  return /^(https?:)?\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:')
    ? path
    : `${baseUrl}/${String(path).replace(/^\/+/, '')}`;
};

export default fileUrl;
