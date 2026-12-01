'use strict';

const root = document.documentElement;
const themeToggle = document.querySelector('#theme-toggle');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');

function syncTheme() {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : systemTheme.matches;
    themeToggle.setAttribute('aria-pressed', String(dark));
    themeToggle.title = dark ? '切换为浅色' : '切换为深色';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#111b16' : '#f4f6ef';
}

themeToggle.addEventListener('click', () => {
    root.dataset.theme = themeToggle.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark';
    try {
        localStorage.setItem('hhw-theme', root.dataset.theme);
    } catch {}
    syncTheme();
});
systemTheme.addEventListener('change', syncTheme);
syncTheme();
themeToggle.hidden = false;

const clockTime = document.querySelector('#clock-time');
const clockDate = document.querySelector('#clock-date');
const timeFormat = new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
});
const dateFormat = new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
});

function updateClock() {
    const now = new Date();
    const localDate = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0')
    ].join('-');

    clockTime.textContent = timeFormat.format(now);
    clockTime.dateTime = clockTime.textContent;
    if (clockDate.dateTime !== localDate) {
        clockDate.textContent = dateFormat.format(now);
        clockDate.dateTime = localDate;
    }
}

updateClock();
setInterval(updateClock, 1000);

const engines = {
    bing: { url: 'https://www.bing.com/search', parameter: 'q' },
    baidu: { url: 'https://www.baidu.com/s', parameter: 'wd' },
    google: { url: 'https://www.google.com/search', parameter: 'q' }
};
const webSearch = document.querySelector('#web-search');
const engineChoice = document.querySelector('#engine');
const webQuery = document.querySelector('#web-query');

try {
    const engine = localStorage.getItem('hhw-engine');
    if (Object.hasOwn(engines, engine)) engineChoice.value = engine;
} catch {}

function syncEngine() {
    const engine = engines[engineChoice.value] || engines.bing;
    webSearch.action = engine.url;
    webQuery.name = engine.parameter;
}

engineChoice.addEventListener('change', () => {
    syncEngine();
    try {
        localStorage.setItem('hhw-engine', engineChoice.value);
    } catch {}
});
webSearch.addEventListener('submit', (event) => {
    webQuery.value = webQuery.value.trim();
    if (!webQuery.value) {
        event.preventDefault();
        webQuery.reportValidity();
    }
});
syncEngine();
engineChoice.hidden = false;

const filterQuery = document.querySelector('#filter-query');
const filterControls = document.querySelector('#filters');
const filterButtons = Array.from(filterControls.querySelectorAll('button'));
const categories = Array.from(document.querySelectorAll('[data-category]'), (section) => ({
    section,
    links: Array.from(section.querySelectorAll('.links li'), (item) => {
        const link = item.querySelector('a');
        return {
            item,
            text: [link.textContent, link.href, link.title, section.querySelector('h3').textContent]
                .join(' ').normalize('NFKC').toLowerCase()
        };
    })
}));
const linkCount = document.querySelector('#link-count');
const emptyState = document.querySelector('#empty-state');
let activeFilter = 'all';

function renderDirectory() {
    const tokens = filterQuery.value.normalize('NFKC').toLowerCase().trim().split(/\s+/).filter(Boolean);
    let visibleCategories = 0;
    let visibleLinks = 0;

    for (const { section, links } of categories) {
        const inCategory = activeFilter === 'all' || activeFilter === section.dataset.category;
        let categoryMatches = 0;
        for (const { item, text } of links) {
            const matches = inCategory && tokens.every((token) => text.includes(token));
            item.hidden = !matches;
            if (matches) categoryMatches += 1;
        }
        section.hidden = categoryMatches === 0;
        if (categoryMatches > 0) visibleCategories += 1;
        visibleLinks += categoryMatches;
    }

    linkCount.textContent = visibleCategories + ' 个分类 · ' + visibleLinks + ' 个网址';
    emptyState.hidden = visibleLinks > 0;
}

function selectFilter(category) {
    activeFilter = category;
    for (const button of filterButtons) {
        button.setAttribute('aria-pressed', String(button.dataset.filter === activeFilter));
    }
    renderDirectory();
}

for (const button of filterButtons) {
    button.addEventListener('click', () => selectFilter(button.dataset.filter));
}
filterQuery.addEventListener('input', renderDirectory);
document.querySelector('#reset-filter').addEventListener('click', () => {
    filterQuery.value = '';
    selectFilter('all');
    filterQuery.focus();
});
document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.isComposing || event.altKey) return;
    const editing = event.target instanceof HTMLElement &&
        (event.target.isContentEditable || event.target.matches('input, textarea, select'));
    const slash = event.key === '/' && !editing && !event.metaKey && !event.ctrlKey;
    const shortcut = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
    if (slash || shortcut) {
        event.preventDefault();
        filterQuery.focus();
        filterQuery.select();
    }
});
filterControls.hidden = false;
document.querySelector('#directory-search').hidden = false;

const weatherButton = document.querySelector('#weather-button');
const weatherCity = document.querySelector('#weather-city');
const weatherTemp = document.querySelector('#weather-temp');
const weatherStatus = document.querySelector('#weather-status');
const weatherNames = new Map([
    [0, '晴朗'], [1, '大致晴朗'], [2, '局部多云'], [3, '阴天'],
    [45, '雾'], [48, '冻雾'],
    [51, '小毛毛雨'], [53, '毛毛雨'], [55, '强毛毛雨'],
    [56, '小冻毛毛雨'], [57, '强冻毛毛雨'],
    [61, '小雨'], [63, '中雨'], [65, '大雨'], [66, '小冻雨'], [67, '强冻雨'],
    [71, '小雪'], [73, '中雪'], [75, '大雪'], [77, '雪粒'],
    [80, '小阵雨'], [81, '阵雨'], [82, '强阵雨'], [85, '小阵雪'], [86, '强阵雪'],
    [95, '雷暴'], [96, '雷暴伴冰雹'], [97, '强雷暴'], [99, '雷暴伴冰雹']
]);
let weatherRequest;
let displayedCity = '';

async function updateWeather() {
    weatherRequest?.abort();
    const request = new AbortController();
    weatherRequest = request;
    const { value, dataset: coordinates } = weatherCity.selectedOptions[0];
    const timeout = setTimeout(() => request.abort(), 9000);

    if (displayedCity !== value) {
        weatherTemp.hidden = true;
        weatherStatus.textContent = '正在获取天气…';
    }
    weatherStatus.hidden = false;
    if (document.activeElement === weatherButton) weatherCity.focus({ preventScroll: true });
    weatherButton.hidden = true;

    try {
        const endpoint = new URL('https://api.open-meteo.com/v1/forecast');
        endpoint.search = new URLSearchParams({
            latitude: coordinates.latitude,
            longitude: coordinates.longitude,
            current: 'temperature_2m,weather_code'
        });
        const response = await fetch(endpoint, { signal: request.signal });
        if (!response.ok) throw new Error('Weather request failed');
        const { current } = await response.json();
        if (!Number.isFinite(current?.temperature_2m)) throw new Error('Missing temperature');
        if (weatherRequest !== request) return;

        displayedCity = value;
        weatherTemp.textContent = String(Math.round(current.temperature_2m)) + '°C';
        weatherTemp.hidden = false;
        weatherStatus.textContent = weatherNames.get(current.weather_code) || '暂无天气描述';
    } catch {
        if (weatherRequest !== request) return;
        weatherStatus.textContent = weatherTemp.hidden ? '天气暂不可用' : '显示上次天气';
        weatherButton.hidden = false;
    } finally {
        clearTimeout(timeout);
        if (weatherRequest === request) weatherRequest = undefined;
    }
}

try {
    const city = localStorage.getItem('hhw-weather-city');
    if (Array.from(weatherCity.options).some((option) => option.value === city)) weatherCity.value = city;
} catch {}

weatherCity.addEventListener('change', () => {
    try {
        localStorage.setItem('hhw-weather-city', weatherCity.value);
    } catch {}
    updateWeather();
});
weatherButton.addEventListener('click', updateWeather);
weatherCity.hidden = false;
updateWeather();
setInterval(() => {
    if (!document.hidden) updateWeather();
}, 30 * 60 * 1000);
