'use strict';

module.exports = function(list, filterID) {
  var sorted = list.slice();

  switch (filterID) {
    case 'popular':
      sorted.sort(function(a, b) {
        return b.likes - a.likes;
      });
      break;
    case 'new':
      sorted.sort(function(a, b) {
        return b.created - a.created;
      });
      break;
    case 'discussed':
      sorted.sort(function(a, b) {
        return b.comments - a.comments;
      });
      break;
    default:
      return list;
  }

  return sorted;
};
