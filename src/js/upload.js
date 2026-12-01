/* global Resizer: true */

/**
 * @fileoverview
 * @author Igor Alexeenko (o0)
 */

'use strict';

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

  var utilities = require('./utilities');
  var addPicture = require('./pictures');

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
