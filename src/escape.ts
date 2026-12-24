/** Text that can be put in markup as it is. */
export const escape = (text: string) =>
  text.replace(
    /[&<>"]/g,
    (char) =>
      ({ '"': "&quot;", "&": "&amp;", "<": "&lt;", ">": "&gt;" })[char] ?? char,
  )
