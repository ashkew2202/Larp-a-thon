// Which scene comes next. Only a survived week earns the credits.
export const afterEnd = (game) => (game.over === 'burnout' ? 'Campus' : 'Credits');
export const afterTitle = () => 'HowTo';
