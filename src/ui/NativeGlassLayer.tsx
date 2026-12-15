// Web and Android: no system glass layer. Glass.tsx draws the blur look there. The iOS version is NativeGlassLayer.ios.tsx.
export function NativeGlassLayer(_props: { radius: number; tint?: string }): null {
  return null;
}
