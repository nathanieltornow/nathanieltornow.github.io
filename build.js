const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const cv = yaml.load(fs.readFileSync(path.join(__dirname, 'cv.yaml'), 'utf8'));

function authors(list) {
  return list.map(a =>
    a === cv.name ? `<span class="me">${a}</span>` : a
  ).join(', ');
}

function pubLinks(pub) {
  const links = [
    ['paper', pub.url],
    ['preprint', pub.preprint],
    ['project page', pub.project],
    ['interactive demo', pub.demo],
    ['slides', pub.slides],
    ['code', pub.code],
  ].filter(([, url]) => url);
  return links.map(([label, url]) => `<a href="${url}">${label}</a>`).join(' ');
}

const newsHtml = (cv.news || []).map(n => `
        <li>
          <span class="date">${n.date}</span>
          <span>${n.text}</span>
        </li>`).join('\n');

function publicationList(publications) {
  if (!publications.length) return '';
  const items = publications.map(p => {
    const links = pubLinks(p);
    const venue = p.venueUrl ? `<a href="${p.venueUrl}">${p.venue}</a>` : p.venue;
    const target = p.project || p.url || p.preprint;
    const preview = p.preview ? `<img class="project-preview" src="${p.preview}" alt="">` : '';
    const heading = target ? `<a href="${target}">${preview}${p.title}</a>` : p.title;
    return `
        <li>
          <span class="venue">${venue}</span>
          <div>
            <h3>${heading}</h3>
            <p class="authors">${authors(p.authors)}</p>${p.status ? `
            <p class="status">${p.status}</p>` : ''}${links ? `
            <div class="resources">${links}</div>` : ''}${p.note ? `
            <p class="award">${p.note}</p>` : ''}
          </div>
        </li>`;
  }).join('\n');
  return `
      <ul class="publications">${items}
      </ul>`;
}

function entry(title, period, details) {
  return `
        <li>
          <div class="entry">
            <span>${title}</span>
            <span class="period">${period}</span>
          </div>${details.map(text => `
          <p class="detail">${text}</p>`).join('')}
        </li>`;
}

const experienceHtml = cv.experience.filter(e => e.selected !== false).map(e => {
  const details = (e.details || []).map(text => text.endsWith('.') ? text : text + '.');
  return entry(`<strong>${e.organization}</strong>, ${e.position}`, e.period, details);
}).join('\n');

const educationHtml = cv.education.map(e => {
  const details = e.note ? [e.note] : [];
  if (e.thesis) {
    const title = e.thesisUrl ? `<a href="${e.thesisUrl}">${e.thesis}</a>` : e.thesis;
    details.push(`<i>Thesis</i> ${title}`);
  }
  return entry(`<strong>${e.degree}</strong>, ${e.institution}`, e.period, details);
}).join('\n');

const linksHtml = cv.links.map(l => `<a href="${l.url}">${l.label}</a>`).join('\n        ');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${cv.name}</title>
  <link rel="preload" href="fonts/LinBiolinum_R.otf" as="font" type="font/otf" crossorigin>
  <link rel="stylesheet" href="paper.css">
  <link rel="stylesheet" href="portfolio.css">
</head>
<body id="top">
  <main>
    <header>
      <div class="running">
        <a href="https://www.tum.de/en/">TU Munich</a>
        <nav aria-label="Sections">
          <a href="#news">News</a>
          <a href="#publications">Publications</a>
          <a href="#education">Education</a>
          <a href="#experience">Experience</a>
        </nav>
      </div>
      <h1>${cv.name}</h1>
      <address><a href="mailto:${cv.email}">${cv.email}</a></address>
      <nav class="resources" aria-label="Curriculum vitae and profiles">
        <a href="cv.pdf">CV (PDF)</a>
        ${linksHtml}
      </nav>
      <div class="profile">
        <img src="avatar.png" width="460" height="460" alt="${cv.name}">
        <p>${cv.about.trim()}</p>
      </div>
    </header>

    <section id="news">
      <h2>News</h2>
      <ul class="news">${newsHtml}
      </ul>
    </section>

    <section id="publications">
      <h2>Publications</h2>${publicationList(cv.publications.filter(p => !p.category))}
    </section>

    <section id="education">
      <h2>Education</h2>
      <ul class="entries">${educationHtml}
      </ul>
    </section>

    <section id="experience">
      <h2>Selected Experience</h2>
      <ul class="entries">${experienceHtml}
      </ul>
    </section>

    <footer>
      <span>${cv.name}</span>
      <a href="#top">Back to top ↑</a>
    </footer>
  </main>
</body>
</html>`;

const dist = path.join(__dirname, 'dist');
fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(path.join(dist, 'index.html'), html);

const staticDir = path.join(__dirname, 'static');
if (fs.existsSync(staticDir)) {
  fs.cpSync(staticDir, dist, { recursive: true });
}

console.log('Built dist/index.html');
