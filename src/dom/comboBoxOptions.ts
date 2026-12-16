/** Defines combo box options fields for group. */

export interface ComboBoxOption {
  value: string;
  label: string;
  group?: string;
}

export function createOptionFilter<T extends ComboBoxOption>() {
  const indexes = new WeakMap<readonly T[], ReturnType<typeof indexComboBoxOptions<T>>>();
  return (options: readonly T[], query: string, filter?: false | ((option: T, query: string) => boolean)) => {
    if (filter === false) return options;
    if (filter) return options.filter(option => filter(option, query));
    if (!query) return options;
    let index = indexes.get(options);
    if (!index) {
      index = indexComboBoxOptions(options);
      indexes.set(options, index);
    }
    return filterComboBoxOptions(index, query);
  };
}

function indexComboBoxOptions<T extends ComboBoxOption>(options: readonly T[]) {
  return options.map(option => ({
    option, terms: [option.label, option.group ?? '', option.value].map(term => term.toLowerCase()),
  }));
}

function filterComboBoxOptions<T extends ComboBoxOption>(index: ReturnType<typeof indexComboBoxOptions<T>>, text: string) {
  const search = text.toLowerCase();
  const matches: T[] = [];
  for (const { option, terms } of index) if (terms.some(term => term.includes(search))) matches.push(option);
  return matches;
}

export function comboBoxItems<T extends ComboBoxOption>(options: readonly T[]) {
  const items: Array<{ key: string; option?: T; group?: string; optionIndex?: number }> = [];
  options.forEach((option, index) => {
    if (option.group && option.group !== options[index - 1]?.group) items.push({ key: 'group:' + option.value, group: option.group });
    items.push({ key: 'option:' + option.value, option, optionIndex: index });
  });
  return items;
}
