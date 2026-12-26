// =====================================================================
//  PAÍS Y BANDERA DE CADA JUGADOR
//  Las banderas son imágenes de frontend/banderas porque Windows no dibuja los
//  emojis de banderas. Para agregar un país: su línea aquí, su imagen en
//  banderas/ y su código en COUNTRY_IDS de backend/server.js.
//  Banderas: flag-icons (licencia MIT, ver banderas/LICENCIA.txt).
// =====================================================================
const COUNTRIES_LATAM = {
    ar: 'Argentina', bo: 'Bolivia', br: 'Brasil', cl: 'Chile', co: 'Colombia', cr: 'Costa Rica', cu: 'Cuba',
    ec: 'Ecuador', sv: 'El Salvador', gt: 'Guatemala', ht: 'Haití', hn: 'Honduras', mx: 'México', ni: 'Nicaragua',
    pa: 'Panamá', py: 'Paraguay', pe: 'Perú', pr: 'Puerto Rico', do: 'República Dominicana', uy: 'Uruguay', ve: 'Venezuela'
};
const COUNTRIES_OTHER = {
    de: 'Alemania', au: 'Australia', be: 'Bélgica', bz: 'Belice', ca: 'Canadá', cn: 'China', kr: 'Corea del Sur',
    es: 'España', us: 'Estados Unidos', ph: 'Filipinas', fr: 'Francia', gy: 'Guyana', id: 'Indonesia', it: 'Italia',
    jm: 'Jamaica', jp: 'Japón', my: 'Malasia', nl: 'Países Bajos', pt: 'Portugal', gb: 'Reino Unido', se: 'Suecia',
    ch: 'Suiza', sr: 'Surinam', th: 'Tailandia', tt: 'Trinidad y Tobago', vn: 'Vietnam'
};
const COUNTRIES = { ...COUNTRIES_LATAM, ...COUNTRIES_OTHER };
const countryName = (code) => (Object.hasOwn(COUNTRIES, code || '') ? COUNTRIES[code] : '');

// Imagen de la bandera ('' si no eligió país)
function flagHTML(code) {
    const name = countryName(code);
    return name ? `<img class="bandera" src="/banderas/${code}.png" alt="${name}" title="${name}">` : '';
}

// Bandera de un participante de torneo o usuario, según su id
function flagOf(id) {
    const key = String(id).replace(/^usr-/, '');
    const user = state.users.find(u => String(u.id) === key);
    return flagHTML(user && user.country);
}

function fillCountrySelect(id, value = '') {
    const sel = document.getElementById(id);
    if (!sel) return;
    const options = (list) => Object.keys(list).map(c => `<option value="${c}">${list[c]}</option>`).join('');
    sel.innerHTML = `<option value="">Sin elegir</option>
        <optgroup label="Latinoamérica">${options(COUNTRIES_LATAM)}</optgroup>
        <optgroup label="Otros países">${options(COUNTRIES_OTHER)}</optgroup>`;
    sel.value = countryName(value) ? value : '';
    showCountryFlag(sel);
}

// Muestra la bandera al lado de la lista apenas se elige el país
function showCountryFlag(sel) {
    sel.parentElement.querySelector('.pais-bandera').innerHTML =
        flagHTML(sel.value) || '<i class="ph-bold ph-globe-hemisphere-west"></i>';
}
