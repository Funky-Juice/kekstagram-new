/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ "./src/js/createPictureElem.js"
/*!*************************************!*\
  !*** ./src/js/createPictureElem.js ***!
  \*************************************/
(module, __unused_webpack_exports, __webpack_require__) {



var Gallery = __webpack_require__(/*! ./gallery */ "./src/js/gallery.js");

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


/***/ },

/***/ "./src/js/gallery.js"
/*!***************************!*\
  !*** ./src/js/gallery.js ***!
  \***************************/
(module) {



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


/***/ },

/***/ "./src/js/pictures.js"
/*!****************************!*\
  !*** ./src/js/pictures.js ***!
  \****************************/
(module, __unused_webpack_exports, __webpack_require__) {



var createPictureElement = __webpack_require__(/*! ./createPictureElem */ "./src/js/createPictureElem.js");
var Gallery = __webpack_require__(/*! ./gallery */ "./src/js/gallery.js");

var picturesSource = __webpack_require__(/*! ../../bin/data/data.json */ "./bin/data/data.json");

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


/***/ },

/***/ "./src/js/resizer.js"
/*!***************************!*\
  !*** ./src/js/resizer.js ***!
  \***************************/
(module) {



/**
 * @constructor
 * @param {string} image
 */
var Resizer = function(image) {
  // Изображение, с которым будет вестись работа.
  this._image = new Image();
  this._image.src = image;

  // Холст.
  this._container = document.createElement('canvas');
  this._ctx = this._container.getContext('2d');

  // Создаем холст только после загрузки изображения.
  this._image.onload = function() {
    // Размер холста равен размеру загруженного изображения. Это нужно
    // для удобства работы с координатами.
    // this._container.width = this._image.naturalWidth;
    // this._container.height = this._image.naturalHeight;

    // Холсту задан фиксированный размер
    this._container.width = 582;
    this._container.height = 569;

    /**
     * Предлагаемый размер кадра в виде коэффициента относительно меньшей
     * стороны изображения.
     * @const
     * @type {number}
     */
    var INITIAL_SIDE_RATIO = 0.75;

    // Сторона — 3/4 меньшей стороны фото, но не больше 3/4 меньшей
    // стороны холста, чтобы штриховая рамка помещалась на экране.
    var imageMinSide = Math.min(this._image.naturalWidth, this._image.naturalHeight);
    var canvasMinSide = Math.min(this._container.width, this._container.height);
    var side = Math.round(Math.min(imageMinSide, canvasMinSide) * INITIAL_SIDE_RATIO);

    // Квадрат стоит по центру исходного фото.
    this._resizeConstraint = new Square(
      Math.round((this._image.naturalWidth - side) / 2),
      Math.round((this._image.naturalHeight - side) / 2),
      side);

    // Отрисовка изначального состояния канваса.
    this.setConstraint();
  }.bind(this);

  // Фиксирование контекста обработчиков.
  this._onDragStart = this._onDragStart.bind(this);
  this._onDragEnd = this._onDragEnd.bind(this);
  this._onDrag = this._onDrag.bind(this);
};

Resizer.prototype = {
  /**
   * Родительский элемент канваса.
   * @type {Element}
   * @private
   */
  _element: null,

  /**
   * Положение курсора в момент перетаскивания. От положения курсора
   * рассчитывается смещение на которое нужно переместить изображение
   * за каждую итерацию перетаскивания.
   * @type {Coordinate}
   * @private
   */
  _cursorPosition: null,

  /**
   * Объект, хранящий итоговое кадрирование: сторона квадрата и смещение
   * от верхнего левого угла исходного изображения.
   * @type {Square}
   * @private
   */
  _resizeConstraint: null,

  /**
   * Отрисовка канваса.
   */
  redraw: function() {
    // Очистка изображения.
    this._ctx.clearRect(0, 0, this._container.width, this._container.height);

    // Сохранение состояния канваса.
    this._ctx.save();

    // Установка начальной точки системы координат в центр холста.
    this._ctx.translate(this._container.width / 2, this._container.height / 2);

    var displX = -(this._resizeConstraint.x + this._resizeConstraint.side / 2);
    var displY = -(this._resizeConstraint.y + this._resizeConstraint.side / 2);

    // Отрисовка изображения на холсте. Параметры задают изображение, которое
    // нужно отрисовать и координаты его верхнего левого угла.
    // Координаты задаются от центра холста.
    this._ctx.drawImage(this._image, displX, displY);

    // Отрисовка черной рамки вокруг области кадрирования
    var outterBorderX = this._container.width / 2;
    var outterBorderY = this._container.height / 2;
    var innerBorder = this._resizeConstraint.side / 2;

    this._ctx.lineWidth = 6;
    this._ctx.strokeStyle = 'rgba(0, 0, 0, 0)';
    this._ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    this._ctx.beginPath();
    this._ctx.moveTo(- outterBorderX, - outterBorderY);
    this._ctx.lineTo(outterBorderX, - outterBorderY);
    this._ctx.lineTo(outterBorderX, outterBorderY);
    this._ctx.lineTo(- outterBorderX, outterBorderY);
    this._ctx.lineTo(- outterBorderX, - outterBorderY);

    this._ctx.moveTo(- innerBorder - this._ctx.lineWidth / 2, - innerBorder - this._ctx.lineWidth / 2);
    this._ctx.lineTo(innerBorder - this._ctx.lineWidth, - innerBorder - this._ctx.lineWidth / 2);
    this._ctx.lineTo(innerBorder - this._ctx.lineWidth , innerBorder - this._ctx.lineWidth);
    this._ctx.lineTo(- innerBorder - this._ctx.lineWidth / 2, innerBorder - this._ctx.lineWidth);
    this._ctx.lineTo(- innerBorder - this._ctx.lineWidth / 2, - innerBorder - this._ctx.lineWidth / 2);
    this._ctx.closePath();
    this._ctx.stroke();
    this._ctx.fill('evenodd');

    // Отрисовка размеров кадрируемого изображения
    var imgSizeX = this._image.naturalWidth;
    var imgSizeY = this._image.naturalHeight;
    var imgSize = imgSizeX + ' x ' + imgSizeY;
    var textPositionX = -(imgSize.length * 10) / 2;
    var textPositionY = - (this._resizeConstraint.side / 2) - 20;

    this._ctx.fillStyle = '#ffffff';
    this._ctx.font = "20px sans-serif";
    this._ctx.fillText(imgSize, textPositionX, textPositionY);


    // Отрисовка прямоугольника, обозначающего область изображения после
    // кадрирования. Координаты задаются от центра.
    // Цвет обводки.
    this._ctx.strokeStyle = '#ffe753';
    // Размер штрихов. Первый элемент массива задает длину штриха, второй
    // расстояние между соседними штрихами.
    this._ctx.setLineDash([15, 10]);
    // Смещение первого штриха от начала линии.
    this._ctx.lineDashOffset = 7;

    this._ctx.strokeRect(
        (-this._resizeConstraint.side / 2) - this._ctx.lineWidth / 2,
        (-this._resizeConstraint.side / 2) - this._ctx.lineWidth / 2,
        this._resizeConstraint.side - this._ctx.lineWidth / 2,
        this._resizeConstraint.side - this._ctx.lineWidth / 2);

    // Восстановление состояния канваса, которое было до вызова ctx.save
    // и последующего изменения системы координат. Нужно для того, чтобы
    // следующий кадр рисовался с привычной системой координат, где точка
    // 0 0 находится в левом верхнем углу холста, в противном случае
    // некорректно сработает даже очистка холста или нужно будет использовать
    // сложные рассчеты для координат прямоугольника, который нужно очистить.
    this._ctx.restore();
  },

  /**
   * Включение режима перемещения. Запоминается текущее положение курсора,
   * устанавливается флаг, разрешающий перемещение и добавляются обработчики,
   * позволяющие перерисовывать изображение по мере перетаскивания.
   * @param {number} x
   * @param {number} y
   * @private
   */
  _enterDragMode: function(x, y) {
    this._cursorPosition = new Coordinate(x, y);
    document.body.addEventListener('mousemove', this._onDrag);
    document.body.addEventListener('mouseup', this._onDragEnd);
  },

  /**
   * Выключение режима перемещения.
   * @private
   */
  _exitDragMode: function() {
    this._cursorPosition = null;
    document.body.removeEventListener('mousemove', this._onDrag);
    document.body.removeEventListener('mouseup', this._onDragEnd);
  },

  /**
   * Перемещение изображения относительно кадра.
   * @param {number} x
   * @param {number} y
   * @private
   */
  updatePosition: function(x, y) {
    this.moveConstraint(
        this._cursorPosition.x - x,
        this._cursorPosition.y - y);
    this._cursorPosition = new Coordinate(x, y);
  },

  /**
   * @param {MouseEvent} evt
   * @private
   */
  _onDragStart: function(evt) {
    this._enterDragMode(evt.clientX, evt.clientY);
  },

  /**
   * Обработчик окончания перетаскивания.
   * @private
   */
  _onDragEnd: function() {
    this._exitDragMode();
  },

  /**
   * Обработчик события перетаскивания.
   * @param {MouseEvent} evt
   * @private
   */
  _onDrag: function(evt) {
    this.updatePosition(evt.clientX, evt.clientY);
  },

  /**
   * Добавление элемента в DOM.
   * @param {Element} element
   */
  setElement: function(element) {
    if (this._element === element) {
      return;
    }

    this._element = element;
    this._element.insertBefore(this._container, this._element.firstChild);
    // Обработчики начала и конца перетаскивания.
    this._container.addEventListener('mousedown', this._onDragStart);
  },

  /**
   * Возвращает кадрирование элемента.
   * @return {Square}
   */
  getConstraint: function() {
    return this._resizeConstraint;
  },

  /**
   * Смещает кадрирование на значение указанное в параметрах.
   * @param {number} deltaX
   * @param {number} deltaY
   * @param {number} deltaSide
   */
  moveConstraint: function(deltaX, deltaY, deltaSide) {
    this.setConstraint(
        this._resizeConstraint.x + (deltaX || 0),
        this._resizeConstraint.y + (deltaY || 0),
        this._resizeConstraint.side + (deltaSide || 0));
  },

  /**
   * @param {number} x
   * @param {number} y
   * @param {number} side
   */
  setConstraint: function(x, y, side) {
    if (typeof x !== 'undefined') {
      this._resizeConstraint.x = x;
    }

    if (typeof y !== 'undefined') {
      this._resizeConstraint.y = y;
    }

    if (typeof side !== 'undefined') {
      this._resizeConstraint.side = side;
    }

    requestAnimationFrame(function() {
      this.redraw();
      var resizerChangeEvent = document.createEvent('CustomEvent');
      resizerChangeEvent.initEvent('resizerchange', false, false);
      window.dispatchEvent(resizerChangeEvent);
    }.bind(this));
  },

  /**
   * Удаление. Убирает контейнер из родительского элемента, убирает
   * все обработчики событий и убирает ссылки.
   */
  remove: function() {
    this._element.removeChild(this._container);

    this._container.removeEventListener('mousedown', this._onDragStart);
    this._container = null;
  },

  /**
   * Экспорт обрезанного изображения как HTMLImageElement и исходником
   * картинки в src в формате dataURL.
   * @return {Image}
   */
  exportImage: function() {
    // Создаем Image, с размерами, указанными при кадрировании.
    var imageToExport = new Image();

    // Создается новый canvas, по размерам совпадающий с кадрированным
    // изображением, в него добавляется изображение взятое из канваса
    // с измененными координатами и сохраняется в dataURL, с помощью метода
    // toDataURL. Полученный исходный код, записывается в src у ранее
    // созданного изображения.
    var temporaryCanvas = document.createElement('canvas');
    var temporaryCtx = temporaryCanvas.getContext('2d');
    temporaryCanvas.width = this._resizeConstraint.side;
    temporaryCanvas.height = this._resizeConstraint.side;
    temporaryCtx.drawImage(this._image,
        -this._resizeConstraint.x,
        -this._resizeConstraint.y);
    imageToExport.src = temporaryCanvas.toDataURL('image/png');

    return imageToExport;
  }
};

/**
 * Вспомогательный тип, описывающий квадрат.
 * @constructor
 * @param {number} x
 * @param {number} y
 * @param {number} side
 * @private
 */
var Square = function(x, y, side) {
  this.x = x;
  this.y = y;
  this.side = side;
};

/**
 * Вспомогательный тип, описывающий координату.
 * @constructor
 * @param {number} x
 * @param {number} y
 * @private
 */
var Coordinate = function(x, y) {
  this.x = x;
  this.y = y;
};

window.Resizer = Resizer;

module.exports = window.Resizer;


/***/ },

/***/ "./src/js/upload.js"
/*!**************************!*\
  !*** ./src/js/upload.js ***!
  \**************************/
(__unused_webpack_module, __unused_webpack_exports, __webpack_require__) {

/* global Resizer: true */

/**
 * @fileoverview
 * @author Igor Alexeenko (o0)
 */



/** @enum {string} */
var FileType = {
  'GIF': '',
  'JPEG': '',
  'PNG': '',
  'SVG+XML': ''
};

/** @enum {number} */
var Action = {
  ERROR: 0,
  UPLOADING: 1,
  CUSTOM: 2
};

/**
 * Регулярное выражение, проверяющее тип загружаемого файла. Составляется
 * из ключей FileType.
 * @type {RegExp}
 */
var fileRegExp = new RegExp('^image/(' + Object.keys(FileType).join('|').replace('\+', '\\+') + ')$', 'i');

/**
 * @type {Object.<string, string>}
 */
var filterMap;

/**
 * Объект, который занимается кадрированием изображения.
 * @type {Resizer}
 */
var currentResizer;

/**
 * Удаляет текущий объект {@link Resizer}, чтобы создать новый с другим
 * изображением.
 */
var cleanupResizer = function() {
  if (currentResizer) {
    currentResizer.remove();
    currentResizer = null;
  }
};

/**
 * Ставит одну из трех случайных картинок на фон формы загрузки.
 */
var updateBackground = function() {
  var images = [
    'img/logo-background-1.jpg',
    'img/logo-background-2.jpg',
    'img/logo-background-3.jpg'
  ];

  var backgroundElement = document.querySelector('.upload');
  var randomImageNumber = Math.round(Math.random() * (images.length - 1));
  backgroundElement.style.backgroundImage = 'url(' + images[randomImageNumber] + ')';
};

/**
 * Проверяет, валидны ли данные, в форме кадрирования.
 * @return {boolean}
 */
var leftIndent = document.getElementById('resize-x');
var topIndent = document.getElementById('resize-y');
var constraintSide = document.getElementById('resize-size');
var fwdButton = document.getElementById('resize-fwd');

/**
 * Сколько ответов resizerchange ещё пришли из полей формы.
 * Пока счётчик больше нуля, событие не перезаписывает поле под курсором.
 * @type {number}
 */
var formSyncDepth = 0;

/**
 * Целое из поля кадрирования. Пустая строка и нечисло — null.
 * @param {HTMLInputElement} input
 * @return {?number}
 */
var readResizeValue = function(input) {
  var value = input.value.trim();

  if (value === '') {
    return null;
  }

  var number = Number(value);

  if (!isFinite(number)) {
    return null;
  }

  return Math.round(number);
};

/**
 * Пишет кадр в поля, только если строка там другая, и проверяет «Далее».
 */
var syncFieldsFromResizer = function() {
  var constraint = currentResizer.getConstraint();
  var values = [
    [leftIndent, String(Math.round(constraint.x))],
    [topIndent, String(Math.round(constraint.y))],
    [constraintSide, String(Math.round(constraint.side))]
  ];

  values.forEach(function(pair) {
    if (pair[0].value !== pair[1]) {
      pair[0].value = pair[1];
    }
  });

  resizeFormIsValid();
};

var resizeFormIsValid = function() {
  var x = readResizeValue(leftIndent);
  var y = readResizeValue(topIndent);
  var side = readResizeValue(constraintSide);
  var image = currentResizer && currentResizer._image;
  var valid = image &&
    x !== null &&
    y !== null &&
    side !== null &&
    x >= 0 &&
    y >= 0 &&
    side >= 1 &&
    x + side <= image.naturalWidth &&
    y + side <= image.naturalHeight;

  if (valid) {
    fwdButton.removeAttribute('disabled');
  } else {
    fwdButton.setAttribute('disabled', true);
  }

  return valid;
};

/**
 * Пустой и нечисловой ввод не двигает кадр. Валидные целые сразу
 * становятся рамкой на холсте.
 */
var onResizeControlInput = function() {
  if (!resizeFormIsValid()) {
    return;
  }

  formSyncDepth++;
  currentResizer.setConstraint(
    readResizeValue(leftIndent),
    readResizeValue(topIndent),
    readResizeValue(constraintSide)
  );
};

leftIndent.oninput = onResizeControlInput;
topIndent.oninput = onResizeControlInput;
constraintSide.oninput = onResizeControlInput;

window.addEventListener('resizerchange', function() {
  if (!currentResizer) {
    return;
  }

  if (formSyncDepth > 0) {
    formSyncDepth--;
    return;
  }

  syncFieldsFromResizer();
});

/**
 * Форма загрузки изображения.
 * @type {HTMLFormElement}
 */
var uploadForm = document.forms['upload-select-image'];

/**
 * Форма кадрирования изображения.
 * @type {HTMLFormElement}
 */
var resizeForm = document.forms['upload-resize'];

/**
 * Форма добавления фильтра.
 * @type {HTMLFormElement}
 */
var filterForm = document.forms['upload-filter'];

/**
 * @type {HTMLImageElement}
 */
var filterImage = filterForm.querySelector('.filter-image-preview');

/**
 * @type {HTMLElement}
 */
var uploadMessage = document.querySelector('.upload-message');

/**
 * @param {Action} action
 * @param {string=} message
 * @return {Element}
 */
var showMessage = function(action, message) {
  var isError = false;

  switch (action) {
    case Action.UPLOADING:
      message = message || 'Кексограмим&hellip;';
      break;

    case Action.ERROR:
      isError = true;
      message = message || 'Неподдерживаемый формат файла<br> <a href="' + document.location + '">Попробовать еще раз</a>.';
      break;
  }

  uploadMessage.querySelector('.upload-message-container').innerHTML = message;
  uploadMessage.classList.remove('invisible');
  uploadMessage.classList.toggle('upload-message-error', isError);
  return uploadMessage;
};

var hideMessage = function() {
  uploadMessage.classList.add('invisible');
};

/**
 * Обработчик изменения изображения в форме загрузки. Если загруженный
 * файл является изображением, считывается исходник картинки, создается
 * Resizer с загруженной картинкой, добавляется в форму кадрирования
 * и показывается форма кадрирования.
 * @param {Event} evt
 */
uploadForm.onchange = function(evt) {
  var element = evt.target;
  if (element.id === 'upload-file') {
    // Проверка типа загружаемого файла, тип должен быть изображением
    // одного из форматов: JPEG, PNG, GIF или SVG.
    if (fileRegExp.test(element.files[0].type)) {
      var fileReader = new FileReader();

      showMessage(Action.UPLOADING);

      fileReader.onload = function() {
        cleanupResizer();

        currentResizer = new Resizer(fileReader.result);
        currentResizer.setElement(resizeForm);
        uploadMessage.classList.add('invisible');

        uploadForm.classList.add('invisible');
        resizeForm.classList.remove('invisible');

        hideMessage();
      };

      fileReader.readAsDataURL(element.files[0]);
    } else {
      // Показ сообщения об ошибке, если формат загружаемого файла не поддерживается
      showMessage(Action.ERROR);
    }
  }
};

/**
 * Обработка сброса формы кадрирования. Возвращает в начальное состояние
 * и обновляет фон.
 * @param {Event} evt
 */
resizeForm.onreset = function(evt) {
  evt.preventDefault();

  cleanupResizer();
  updateBackground();

  resizeForm.classList.add('invisible');
  uploadForm.classList.remove('invisible');
};

/**
 * Обработка отправки формы кадрирования. Если форма валидна, экспортирует
 * кропнутое изображение в форму добавления фильтра и показывает ее.
 * @param {Event} evt
 */
resizeForm.onsubmit = function(evt) {
  evt.preventDefault();

  if (resizeFormIsValid()) {
    var image = currentResizer.exportImage().src;

    var thumbnails = filterForm.querySelectorAll('.upload-filter-preview');
    for (var i = 0; i < thumbnails.length; i++) {
      thumbnails[i].style.backgroundImage = 'url(' + image + ')';
    }

    filterImage.src = image;

    resizeForm.classList.add('invisible');
    filterForm.classList.remove('invisible');
  }
};

// Считываем значение для куки фильтра, присваиваем его фото и чекаем её превью
var filterFromCookie = window.Cookies.get('upload-filter') || false;

if(filterFromCookie) {
  filterImage.className = 'filter-image-preview ' + filterFromCookie;
  filterForm.querySelector('#upload-' + filterFromCookie).checked = true;
}

/**
 * Сброс формы фильтра. Показывает форму кадрирования.
 * @param {Event} evt
 */
filterForm.onreset = function(evt) {
  evt.preventDefault();

  filterForm.classList.add('invisible');
  resizeForm.classList.remove('invisible');
};

/**
 * Отправка формы фильтра. Возвращает в начальное состояние, предварительно
 * записав сохраненный фильтр в cookie.
 * @param {Event} evt
 */
var filterToCookie;

// На ленту попадает только эффект превью: «Оригинал» — без класса
var getSelectedFilterClass = function() {
  if (filterImage.classList.contains('filter-chrome')) {
    return 'filter-chrome';
  }

  if (filterImage.classList.contains('filter-sepia')) {
    return 'filter-sepia';
  }

  if (filterImage.classList.contains('filter-marvin')) {
    return 'filter-marvin';
  }

  return '';
};

filterForm.onsubmit = function(evt) {
  evt.preventDefault();

  var utilities = __webpack_require__(/*! ./utilities */ "./src/js/utilities.js");
  var addPicture = __webpack_require__(/*! ./pictures */ "./src/js/pictures.js");

  // Записываем выбранный фильтр в куки
  if(filterToCookie) {
    window.Cookies.set('upload-filter', filterToCookie, {expires: utilities.cookieExpire()});
  }

  addPicture({
    url: filterImage.src,
    likes: 0,
    comments: 0,
    created: Date.now(),
    filter: getSelectedFilterClass()
  });

  cleanupResizer();
  updateBackground();

  filterForm.classList.add('invisible');
  uploadForm.classList.remove('invisible');
};

/**
 * Обработчик изменения фильтра. Добавляет класс из filterMap соответствующий
 * выбранному значению в форме.
 */
filterForm.onchange = function() {
  if (!filterMap) {
    // Ленивая инициализация. Объект не создается до тех пор, пока
    // не понадобится прочитать его в первый раз, а после этого запоминается
    // навсегда.
    filterMap = {
      'none': 'filter-none',
      'chrome': 'filter-chrome',
      'sepia': 'filter-sepia',
      'marvin': 'filter-marvin'
    };
  }

  var selectedFilter = [].filter.call(filterForm['upload-filter'], function(item) {
    return item.checked;
  })[0].value;

  // Запись выбранного фильтра в переменную для куки
  filterToCookie = filterMap[selectedFilter];

  // Класс перезаписывается, а не обновляется через classList потому что нужно
  // убрать предыдущий примененный класс. Для этого нужно или запоминать его
  // состояние или просто перезаписывать.
  filterImage.className = 'filter-image-preview ' + filterMap[selectedFilter];
};

cleanupResizer();
updateBackground();
resizeFormIsValid();


/***/ },

/***/ "./src/js/utilities.js"
/*!*****************************!*\
  !*** ./src/js/utilities.js ***!
  \*****************************/
(module) {



module.exports = {
  // Создаем скрипт для загрузки данных
  loadData: function loadData(url, callback) {
    var callbackName  = 'cb' + String(Math.random()).slice(-6);

    window[callbackName] = function(data) {
      callback(data);
    }

    var script = document.createElement('script');
    script.src = url + '?callback=' + callbackName;
    document.body.appendChild(script);
  },

  // Расчитываем срок хранения куки(количество дней с последнего дня рождения Грейс Хоппер)
  cookieExpire: function cookieExpire() {
    var dateNow = new Date();
    var thisYear = dateNow.getFullYear();
    var GraceHopperBirthday = new Date(thisYear, 11, 9);

    var cookieExpire;
    var msInOneDay = 24 * 60 * 60 * 1000;

    if(dateNow - GraceHopperBirthday > 0) {
      cookieExpire = Math.floor((dateNow - GraceHopperBirthday) / msInOneDay);
    } else {
      GraceHopperBirthday = new Date(thisYear - 1, 11, 9);
      cookieExpire = Math.floor((dateNow - GraceHopperBirthday) / msInOneDay);
    }

    return cookieExpire;
  }
};


/***/ },

/***/ "./bin/data/data.json"
/*!****************************!*\
  !*** ./bin/data/data.json ***!
  \****************************/
(module) {

module.exports = /*#__PURE__*/JSON.parse('[{"likes":40,"comments":12,"url":"photos/1.jpg"},{"likes":125,"comments":49,"url":"photos/2.jpg"},{"likes":350,"comments":20,"url":"photos/3.jpg"},{"likes":61,"comments":0,"url":"failed.jpg"},{"likes":100,"comments":18,"url":"photos/5.jpg"},{"likes":88,"comments":56,"url":"photos/6.jpg"},{"likes":328,"comments":24,"url":"photos/7.jpg"},{"likes":4,"comments":31,"url":"photos/8.jpg"},{"likes":328,"comments":58,"url":"photos/9.jpg"},{"likes":25,"comments":65,"url":"photos/10.jpg"},{"likes":193,"comments":31,"url":"photos/11.jpg"},{"likes":155,"comments":7,"url":"photos/12.jpg"},{"likes":369,"comments":26,"url":"photos/13.jpg"},{"likes":301,"comments":42,"url":"photos/14.jpg"},{"likes":241,"comments":27,"url":"photos/15.jpg"},{"likes":364,"comments":2,"url":"photos/16.jpg"},{"likes":115,"comments":21,"url":"photos/17.jpg"},{"likes":228,"comments":29,"url":"photos/18.jpg"},{"likes":53,"comments":26,"url":"photos/19.jpg"},{"likes":240,"comments":46,"url":"photos/20.jpg"},{"likes":290,"comments":69,"url":"photos/21.jpg"},{"likes":283,"comments":33,"url":"photos/22.jpg"},{"likes":344,"comments":65,"url":"photos/23.jpg"},{"likes":216,"comments":27,"url":"photos/24.jpg"},{"likes":241,"comments":36,"url":"photos/25.jpg"},{"likes":100,"comments":11,"url":"photos/26.mp4","preview":"photos/26.jpg"}]');

/***/ }

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	const __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		const cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		const module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		if (!(moduleId in __webpack_modules__)) {
/******/ 			delete __webpack_module_cache__[moduleId];
/******/ 			const e = new Error("Cannot find module '" + moduleId + "'");
/******/ 			e.code = 'MODULE_NOT_FOUND';
/******/ 			throw e;
/******/ 		}
/******/ 		__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/************************************************************************/
// This entry needs to be wrapped in an IIFE because it needs to be isolated against other modules in the chunk.
(() => {
/*!************************!*\
  !*** ./src/js/main.js ***!
  \************************/


__webpack_require__(/*! ./resizer */ "./src/js/resizer.js");
__webpack_require__(/*! ./upload */ "./src/js/upload.js");
__webpack_require__(/*! ./pictures */ "./src/js/pictures.js");

})();

/******/ })()
;
//# sourceMappingURL=main.js.map