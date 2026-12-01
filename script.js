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
    [95, '雷暴'], [96, '雷暴伴冰雹'], [99, '雷暴伴冰雹']
]);
let weatherCoordinates;
let weatherPending = false;

function locate() {
    return new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => resolve({
                latitude: coords.latitude.toFixed(2),
                longitude: coords.longitude.toFixed(2)
            }),
            reject,
            { timeout: 10000, maximumAge: 10 * 60 * 1000 }
        );
    });
}

async function updateWeather() {
    if (weatherPending) return;
    weatherPending = true;
    weatherButton.setAttribute('aria-disabled', 'true');
    if (!weatherButton.hidden) {
        weatherStatus.textContent = '正在获取天气…';
        weatherStatus.hidden = false;
    }

    try {
        weatherCoordinates ||= await locate();
        const endpoint = new URL('https://api.open-meteo.com/v1/forecast');
        endpoint.search = new URLSearchParams({
            ...weatherCoordinates,
            current: 'temperature_2m,weather_code'
        });
        const response = await fetch(endpoint, { signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error('Weather request failed');
        const { current } = await response.json();
        if (!Number.isFinite(current?.temperature_2m)) throw new Error('Missing temperature');

        weatherTemp.textContent = Math.round(current.temperature_2m) + '°C';
        weatherTemp.hidden = false;
        weatherStatus.textContent = weatherNames.get(current.weather_code) || '当前位置';
        weatherStatus.hidden = false;
        if (document.activeElement === weatherButton) {
            const reading = document.querySelector('#weather-reading');
            reading.tabIndex = -1;
            reading.focus({ preventScroll: true });
        }
        weatherButton.hidden = true;
    } catch (error) {
        if (weatherTemp.hidden) {
            weatherStatus.textContent = error?.code === 1 ? '请允许浏览器访问位置。' : '暂时无法获取天气。';
            weatherStatus.hidden = false;
            weatherButton.textContent = '重试';
        } else {
            weatherStatus.textContent = '更新失败，显示上次天气';
        }
    } finally {
        weatherButton.removeAttribute('aria-disabled');
        weatherPending = false;
    }
}

if (navigator.geolocation) {
    weatherButton.hidden = false;
    weatherButton.addEventListener('click', updateWeather);
    setInterval(() => {
        if (!weatherButton.hidden || document.hidden) return;
        weatherCoordinates = undefined;
        updateWeather();
    }, 30 * 60 * 1000);
} else {
    weatherStatus.textContent = '当前浏览器无法定位。';
    weatherStatus.hidden = false;
}
