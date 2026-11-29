// The collections in the admin's order: those it lists first, then any others as Shopify returned them.
export function orderCollections<T extends { handle: string }>(collections: T[], order: string[]): T[] {
  const rank = (collection: T) => {
    const position = order.indexOf(collection.handle);
    return position === -1 ? order.length : position;
  };
  // Sorting keeps the original order between collections of equal rank.
  return [...collections].sort((a, b) => rank(a) - rank(b));
}
