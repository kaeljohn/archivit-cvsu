const ROLES = Object.freeze({
  STUDENT: 'Student',
  FACULTY: 'Faculty',
  COORDINATOR: 'Coordinator',
});

const ROLE_LIST = Object.freeze(Object.values(ROLES));

module.exports = { ROLES, ROLE_LIST };
