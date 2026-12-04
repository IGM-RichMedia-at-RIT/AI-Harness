// No database today: domos live in this array until the server restarts.
const domos = [];

const addDomo = ({ name, age }) => {
  const domo = { name, age: Number(age) };
  domos.push(domo);
  return domo;
};

const listDomos = () => domos;

const clearDomos = () => {
  domos.length = 0;
};

module.exports = { addDomo, listDomos, clearDomos };
