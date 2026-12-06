// Snack lineup: 6 modes × 21 different snacks. Art lives at art/<mode>/<id>.webp (photos; see docs/ART-SPEC.md).

const LINEUP = {
  candy: [
    ['pb-cup', 'Peanut-butter cup'], ['milk-chocolate-bar', 'Chocolate bar'], ['chocolate-truffle', 'Truffle'],
    ['swirl-lollipop', 'Swirl lollipop'], ['gummy-bear', 'Gummy bear'], ['gummy-worm', 'Gummy worm'],
    ['peppermint', 'Peppermint'], ['gumdrop', 'Gumdrop'], ['jelly-beans', 'Jelly beans'],
    ['candy-cane', 'Candy cane'], ['caramel', 'Caramel'], ['butterscotch', 'Butterscotch'],
    ['cotton-candy', 'Cotton candy'], ['rock-candy', 'Rock candy'], ['licorice-twist', 'Licorice twist'],
    ['marshmallow', 'Marshmallows'], ['candy-corn', 'Candy corn'], ['sour-gummy-ring', 'Sour gummy ring'],
    ['taffy', 'Taffy'], ['malt-ball', 'Malt balls'], ['chocolate-coin', 'Chocolate coin'],
  ],
  crackers: [
    ['cheese-square', 'Cheese squares'], ['saltine', 'Saltine'], ['butter-round', 'Butter cracker'],
    ['graham', 'Graham cracker'], ['pretzel-twist', 'Pretzel'], ['rice-cake', 'Rice cake'],
    ['sandwich-cracker', 'Sandwich cracker'], ['pretzel-sticks', 'Pretzel sticks'], ['oyster-crackers', 'Oyster crackers'],
    ['animal-cracker', 'Animal cracker'], ['water-cracker', 'Water cracker'], ['rye-crispbread', 'Rye crispbread'],
    ['multigrain', 'Multigrain cracker'], ['seaweed-rice-cracker', 'Seaweed rice cracker'], ['cheese-straw', 'Cheese straw'],
    ['pita-chip', 'Pita chip'], ['bagel-chip', 'Bagel chip'], ['breadstick', 'Breadstick'],
    ['butter-rectangle', 'Rectangle cracker'], ['sesame-round', 'Sesame cracker'], ['wheat-square', 'Wheat square'],
  ],
  fruit: [
    ['apple', 'Apple'], ['strawberry', 'Strawberry'], ['banana', 'Banana'], ['orange', 'Orange'],
    ['grapes', 'Grapes'], ['watermelon', 'Watermelon'], ['cherries', 'Cherries'], ['pear', 'Pear'],
    ['peach', 'Peach'], ['pineapple', 'Pineapple'], ['lemon', 'Lemon'], ['kiwi', 'Kiwi'],
    ['mango', 'Mango'], ['blueberries', 'Blueberries'], ['raspberry', 'Raspberry'], ['plum', 'Plum'],
    ['pomegranate', 'Pomegranate'], ['coconut', 'Coconut'], ['cantaloupe', 'Cantaloupe'],
    ['blackberry', 'Blackberry'], ['dragon-fruit', 'Dragon fruit'],
  ],
  cheese: [
    ['cheddar', 'Cheddar'], ['swiss', 'Swiss'], ['brie', 'Brie'], ['blue-cheese', 'Blue cheese'],
    ['gouda', 'Gouda'], ['mozzarella', 'Mozzarella'], ['parmesan', 'Parmesan'], ['cheese-wheel', 'Cheese wheel'],
    ['string-cheese', 'String cheese'], ['feta', 'Feta'], ['goat-cheese', 'Goat cheese'], ['camembert', 'Camembert'],
    ['pepper-jack', 'Pepper jack'], ['provolone', 'Provolone'], ['american-slice', 'American cheese'],
    ['halloumi', 'Halloumi'], ['manchego', 'Manchego'], ['colby-jack', 'Colby jack'],
    ['smoked-cheese', 'Smoked cheese'], ['burrata', 'Burrata'], ['cheese-curds', 'Cheese curds'],
  ],
  nuts: [
    ['peanuts-in-shell', 'Peanuts in the shell'], ['honey-roasted-peanuts', 'Honey-roasted peanuts'], ['almonds', 'Almonds'],
    ['chocolate-almonds', 'Chocolate almonds'], ['sugared-almonds', 'Sugared almonds'], ['cashews', 'Cashews'],
    ['walnut', 'Walnut'], ['pecans', 'Pecans'], ['pistachios', 'Pistachios'],
    ['hazelnuts', 'Hazelnuts'], ['macadamias', 'Macadamias'], ['brazil-nuts', 'Brazil nuts'],
    ['pine-nuts', 'Pine nuts'], ['chestnuts', 'Roasted chestnuts'], ['sunflower-seeds', 'Sunflower seeds'],
    ['pumpkin-seeds', 'Pumpkin seeds'], ['trail-mix', 'Trail mix'], ['peanut-brittle', 'Peanut brittle'],
    ['pecan-praline', 'Pecan praline'], ['crunchy-corn', 'Crunchy corn'], ['nut-cluster', 'Nut cluster'],
  ],
  cookies: [
    ['chocolate-chip', 'Chocolate chip'], ['oatmeal-raisin', 'Oatmeal raisin'], ['sprinkle-sugar', 'Sprinkle cookie'],
    ['florentine', 'Florentine'], ['peanut-butter', 'Peanut-butter cookie'], ['double-chocolate', 'Double chocolate'],
    ['sandwich-cookie', 'Sandwich cookie'], ['shortbread', 'Shortbread'], ['gingerbread-man', 'Gingerbread man'],
    ['macaron', 'Macaron'], ['fortune-cookie', 'Fortune cookie'], ['black-and-white', 'Black and white'],
    ['thumbprint', 'Thumbprint'], ['biscotti', 'Biscotti'], ['madeleine', 'Madeleine'],
    ['linzer', 'Linzer cookie'], ['iced-star', 'Iced star'], ['pinwheel', 'Pinwheel'],
    ['pink-wafers', 'Pink wafers'], ['stroopwafel', 'Stroopwafel'], ['snowball', 'Snowballs'],
  ],
};

export const MODES = [
  { id: 'candy', label: 'Candy', sample: 'pb-cup' },
  { id: 'crackers', label: 'Crackers', sample: 'pretzel-twist' },
  { id: 'fruit', label: 'Fruit', sample: 'strawberry' },
  { id: 'cheese', label: 'Cheese', sample: 'swiss' },
  { id: 'nuts', label: 'Nuts', sample: 'pistachios' },
  { id: 'cookies', label: 'Cookies', sample: 'chocolate-chip' },
];

export const modeLabel = (id) => MODES.find((m) => m.id === id)?.label ?? id;

/** Snack key format: "<mode>/<id>". */
export const SNACKS_BY_MODE = Object.fromEntries(
  Object.entries(LINEUP).map(([mode, list]) => [mode, list.map(([id]) => `${mode}/${id}`)]),
);

const NAMES = Object.fromEntries(
  Object.entries(LINEUP).flatMap(([mode, list]) => list.map(([id, name]) => [`${mode}/${id}`, name])),
);

export const snackName = (key) => NAMES[key] ?? key;
export const snackSrc = (key) => `art/${key}.webp`;
export const ALL_SNACK_FILES = Object.values(SNACKS_BY_MODE).flat().map(snackSrc);
