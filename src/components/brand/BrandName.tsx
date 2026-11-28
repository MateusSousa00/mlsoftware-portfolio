/**
 * "M&L Software" in running text. Archivo's ampersand reads like an "Ɛ" at small sizes, so the
 * "&" alone uses a classic grotesque form closer to the wordmark's.
 */
export function BrandName() {
  return (
    <>
      M<span className="font-[Arial,Helvetica,sans-serif]">&amp;</span>L Software
    </>
  );
}
