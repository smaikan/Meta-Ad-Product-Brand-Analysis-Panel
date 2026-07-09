// koşullu className parçalarını boşluklarla birleştirerek bileşenleri sade tutuyorum.
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
