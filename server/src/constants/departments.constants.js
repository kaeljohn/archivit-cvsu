const DEPARTMENTS = Object.freeze({
  DIT: 'DIT',
  DCS: 'DCS',
  DCE: 'DCE',
});

const DEPARTMENT_LIST = Object.freeze(Object.values(DEPARTMENTS));

module.exports = { DEPARTMENTS, DEPARTMENT_LIST };
