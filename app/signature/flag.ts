// Deprecated compatibility exports: there is one live workspace on every browser build.
export const available=typeof location!=='undefined';
export const signature=available;
export function preferredWorkspace(_email:string){return available}
