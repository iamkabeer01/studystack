// Next.js handles its own chunks; ordinary links and public files need the same prefix.
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
export const siteUrl = path => `${basePath}/${path}`;
