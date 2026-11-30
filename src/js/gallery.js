'use strict';

var VIDEO_URL = /\.(mp4|webm|ogg)$/i;

var Gallery = function() {
  // Массив объектов для отображения
  this.pictures = [];

  // Номер текущей фотографии в галерее
  this.activePicture = 0;

  // Ссылки на DOM элементы
  this.galleryContainer = document.querySelector('.gallery-overlay');
  this.galleryClose = this.galleryContainer.querySelector('.gallery-overlay-close');
  this.galleryImage = this.galleryContainer.querySelector('.gallery-overlay-image');
  this.galleryPreview = this.galleryContainer.querySelector('.gallery-overlay-preview');
  this.galleryVideo = null;
  this.galleryLikes = this.galleryContainer.querySelector('.likes-count');
  this.galleryComments = this.galleryContainer.querySelector('.comments-count');
}

Gallery.prototype = {
  setPictures: function(pictures) {
    this.pictures = pictures;
    // console.log(this.pictures.length - 1);
  },

  show: function(pictureNum) {
    var self = this;

    this.galleryClose.onclick = function () {
      self.hide();
    };

    // Обработчик нажатия esc/enter
    this.onCloseKeydownHandler = function(evt) {
      if (evt.keyCode === 27 || evt.keyCode === 13) {
        evt.preventDefault();
        self.hide();
      }
    };

    window.addEventListener('keydown', this.onCloseKeydownHandler);

    // Обработчик нажатия space
    this.onNextKeydownHandler = function(evt) {
      if (evt.keyCode === 32) {
        evt.preventDefault();

        pictureNum = (pictureNum + 1) % self.pictures.length;
        self.setActivePicture(pictureNum);
      }
    };

    window.addEventListener('keydown', this.onNextKeydownHandler);

    this.galleryImage.onclick = function() {
      pictureNum = (pictureNum + 1) % self.pictures.length;
      self.setActivePicture(pictureNum);
    };

    this.galleryContainer.classList.remove('invisible');

    this.setActivePicture(pictureNum);
  },

  hide: function() {
    this.removeVideo();
    this.galleryContainer.classList.add('invisible');

    this.galleryClose.onclick = null;
    this.galleryImage.onclick = null;

    window.removeEventListener('keydown', this.onCloseKeydownHandler);
    window.removeEventListener('keydown', this.onNextKeydownHandler);
  },

  setActivePicture: function(pictureNum) {
    var picture = this.pictures[pictureNum];

    this.activePicture = pictureNum;
    this.removeVideo();

    this.galleryImage.className = 'gallery-overlay-image';
    if (picture.filter) {
      this.galleryImage.classList.add(picture.filter);
    }

    if (VIDEO_URL.test(picture.url)) {
      this.showVideo(picture);
    } else {
      this.galleryImage.style.display = '';
      this.galleryImage.src = picture.url;
    }

    this.galleryLikes.innerText = picture.likes;
    this.galleryComments.innerText = picture.comments;
  },

  showVideo: function(picture) {
    var video = document.createElement('video');

    video.className = 'gallery-overlay-video' + (picture.filter ? ' ' + picture.filter : '');
    video.controls = true;
    video.autoplay = true;
    video.poster = picture.preview || '';
    video.src = picture.url;

    this.galleryImage.style.display = 'none';
    this.galleryPreview.insertBefore(video, this.galleryImage);
    this.galleryVideo = video;
  },

  removeVideo: function() {
    var video = this.galleryVideo;

    if (!video) {
      return;
    }

    video.pause();
    video.src = '';
    video.remove();
    this.galleryVideo = null;
  }
}

module.exports = new Gallery();
