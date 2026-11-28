/* Filters the generated page-count report in place.
 *
 * The report is a flat list of div.publisher blocks, each one headed by
 * <h2><img alt='Country'> Publisher name</h2>. From that we build, at the top
 * of the page, a country drop-down and a publisher name filter. A publisher
 * block stays visible only when it passes both filters.
 */
(function () {
    'use strict';

    var TEXT_NODE = 3;

    /* The publisher name is the text of the h2 that follows the flag image. */
    function publisherName(heading) {
        var name = '';
        for (var i = 0; i < heading.childNodes.length; i++) {
            var node = heading.childNodes[i];
            if (node.nodeType === TEXT_NODE) {
                name += node.nodeValue;
            }
        }
        return name.replace(/\s+/g, ' ').trim();
    }

    var publishers = [];
    var blocks = document.querySelectorAll('div.publisher');
    for (var i = 0; i < blocks.length; i++) {
        var heading = blocks[i].querySelector('h2');
        var flag = heading.querySelector('img');
        var name = publisherName(heading);
        publishers.push({
            div: blocks[i],
            name: name,
            lowerName: name.toLowerCase(),
            /* A publisher with no country in the database has no flag image. */
            country: flag && flag.alt.trim() ? flag.alt.trim() : 'Unknown'
        });
    }

    function countriesOf(list) {
        var countries = [];
        for (var i = 0; i < list.length; i++) {
            if (countries.indexOf(list[i].country) === -1) {
                countries.push(list[i].country);
            }
        }
        countries.sort(function (a, b) {
            return a.localeCompare(b);
        });
        return countries;
    }

    function labelled(text, control) {
        var label = document.createElement('label');
        label.appendChild(document.createTextNode(text + ' '));
        label.appendChild(control);
        return label;
    }

    /* The catch-all goes in first: inserting an option ahead of options a select
       already holds leaves the old first one selected. */
    var countryFilter = document.createElement('select');
    var allCountries = document.createElement('option');
    allCountries.value = '';
    allCountries.appendChild(document.createTextNode('All countries'));
    countryFilter.appendChild(allCountries);
    var countries = countriesOf(publishers);
    for (var i = 0; i < countries.length; i++) {
        var option = document.createElement('option');
        option.value = countries[i];
        option.appendChild(document.createTextNode(countries[i]));
        countryFilter.appendChild(option);
    }

    var nameFilter = document.createElement('input');
    nameFilter.type = 'search';
    nameFilter.placeholder = 'Search...';
    nameFilter.setAttribute('autocomplete', 'off');

    var bar = document.createElement('div');
    bar.className = 'page-count-filters';
    bar.appendChild(labelled('Country:', countryFilter));
    bar.appendChild(labelled('Publisher:', nameFilter));
    document.body.insertBefore(bar, document.body.firstChild);

    var style = document.createElement('style');
    style.textContent = '.page-count-filters{display:flex;flex-wrap:wrap;gap:1em;' +
        'align-items:baseline;margin:0 0 1.5em;padding:0.5em;background:#f4f4f4;}' +
        '.page-count-filters label{font-weight:bold;}' +
        '.page-count-filters input,.page-count-filters select{font:inherit;}';
    document.head.appendChild(style);

    function filter() {
        var country = countryFilter.value;
        var needle = nameFilter.value.trim().toLowerCase();
        for (var i = 0; i < publishers.length; i++) {
            var publisher = publishers[i];
            var visible = (country === '' || publisher.country === country) &&
                (needle === '' || publisher.lowerName.indexOf(needle) !== -1);
            /* Inline display, so this wins whatever style.css does to .publisher. */
            publisher.div.style.display = visible ? '' : 'none';
        }
    }

    countryFilter.addEventListener('change', filter);
    nameFilter.addEventListener('input', filter);

    /* Also covers a reload, where the browser restores the previous field values. */
    filter();
}());
