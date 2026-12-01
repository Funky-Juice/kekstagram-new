'use strict';

var createPictureElement = require('./createPictureElem');
var Gallery = require('./gallery');

var picturesSource = require('../../bin/data/data.json');

var FILTER_DELAY = 300;
var TWO_WEEKS = 2 * 7 * 24 * 60 * 60 * 1000;
// Фиксированная точка: одно и то же фото всегда получает одну дату
var CREATED_ORIGIN = Date.UTC(2016, 0, 1);
var picturesContainer = document.querySelector('.pictures');
var filtersForm = document.querySelector('.filters');
var activeFilter = 'popular';
var filterTimer;

filtersForm.classList.add('hidden');

// Метка из url в диапазоне двух недель от фиксированной точки
var getStableCreated = function(url) {
  var hash = 0;

  for (var i = 0; i < url.length; i++) {
    hash = ((hash << 5) - hash) + url.charCodeAt(i);
    hash |= 0;
  }

  return CREATED_ORIGIN + ((hash >>> 0) % TWO_WEEKS);
};

var picturesData = picturesSource.map(function(item) {
  if (item.created) {
    return item;
  }

  return Object.assign({created: getStableCreated(item.url)}, item);
});

// Популярные — по лайкам, новые — по дате, обсуждаемые — по комментариям
var getSortedPictures = function(pictures, filter) {
  var sorted = pictures.slice();

  switch (filter) {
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
  }

  return sorted;
};

// Выводим список фотографий в блок на основе переданных данных
var renderPictures = function(pictures) {
  picturesContainer.innerHTML = '';
  Gallery.setPictures(pictures);

  pictures.forEach(function(item, i) {
    picturesContainer.appendChild(createPictureElement(item, i));
  });
};

var updatePictures = function() {
  var sorted = getSortedPictures(picturesData, activeFilter);
  renderPictures(sorted);
  return sorted;
};

// Локальная загрузка живёт только в памяти: кладём в общий список и показываем текущей сортировкой
var addPicture = function(picture) {
  picturesData.push(picture);

  var sorted = updatePictures();
  var card = picturesContainer.children[sorted.indexOf(picture)];

  if (card) {
    card.scrollIntoView();
  }
};

var onFiltersChange = function() {
  clearTimeout(filterTimer);
  filterTimer = setTimeout(function() {
    var checked = filtersForm.querySelector('input[name="filter"]:checked');
    activeFilter = checked.value;
    updatePictures();
  }, FILTER_DELAY);
};

var checkedFilter = filtersForm.querySelector('input[name="filter"]:checked');
if (checkedFilter) {
  activeFilter = checkedFilter.value;
}
updatePictures();
filtersForm.addEventListener('change', onFiltersChange);
filtersForm.classList.remove('hidden');

module.exports = addPicture;
