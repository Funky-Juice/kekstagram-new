'use strict';

var createPictureElement = require('./createPictureElem');
var utilities = require('./utilities');
var Gallery = require('./gallery');

var DATA_URL = 'http://localhost:1507/api/pictures';
var FILTER_DELAY = 300;
var picturesContainer = document.querySelector('.pictures');
var filtersForm = document.querySelector('.filters');
var picturesData = [];
var activeFilter = 'popular';
var filterTimer;

filtersForm.classList.add('hidden');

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

utilities.loadData(DATA_URL, function(data) {
  picturesData = data.concat(picturesData);
  var checked = filtersForm.querySelector('input[name="filter"]:checked');
  if (checked) {
    activeFilter = checked.value;
  }
  updatePictures();
  filtersForm.addEventListener('change', onFiltersChange);
  filtersForm.classList.remove('hidden');
});

module.exports = addPicture;
