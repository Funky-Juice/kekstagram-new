'use strict';

var Gallery = require('./gallery');

var IMG_LOAD_TIMEOUT = 2000;

var template = document.getElementById('picture-template');
var templateContent = 'content' in template ? template.content : template;


// Создаём блок фотографии на основе шаблона
function createPictureElement(item, i) {
  var templateElement = templateContent.querySelector('.picture').cloneNode(true);
  var pictureImg = templateElement.getElementsByTagName('img')[0];

  var contentImg = new Image();

  contentImg.onload = function(evt) {
    clearTimeout(timerID);
    pictureImg.src = evt.target.src;
  }
  contentImg.onerror = function() {
    templateElement.classList.add('picture-load-failure');
  };

  contentImg.src = item.preview || item.url;

  if (item.filter) {
    pictureImg.classList.add(item.filter);
  }

  var timerID = setTimeout(function() {
    templateElement.classList.add('picture-load-failure');
  }, IMG_LOAD_TIMEOUT);

  templateElement.onclick = function(evt) {
    evt.preventDefault()
    Gallery.show(i);
  }

  templateElement.querySelector('.picture-comments').innerHTML = item.comments;
  templateElement.querySelector('.picture-likes').innerHTML = item.likes;
  return templateElement;
}

module.exports = createPictureElement;
