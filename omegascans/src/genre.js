load('config.js');

function execute() {
    let tags = [
        { id: 24, name: 'Action' },
        { id: 29, name: 'Ability' },
        { id: 35, name: 'Adventure' },
        { id: 20, name: 'Campus' },
        { id: 27, name: 'Cohabitation' },
        { id: 19, name: 'Comedy' },
        { id: 21, name: 'Crime' },
        { id: 2, name: 'Drama' },
        { id: 3, name: 'Fantasy' },
        { id: 4, name: 'Hardcore' },
        { id: 8, name: 'Harem' },
        { id: 13, name: 'Isekai' },
        { id: 16, name: 'MILF' },
        { id: 11, name: 'Netori' },
        { id: 10, name: 'Novel Adaptation' },
        { id: 33, name: 'NTR' },
        { id: 34, name: 'NTL' },
        { id: 22, name: 'Revenge' },
        { id: 1, name: 'Romance' },
        { id: 32, name: 'Seinen' },
        { id: 23, name: 'Supernatural' },
        { id: 28, name: 'Training' }
    ];

    try {
        let res = fetch(API_URL + '/tags', {
            headers: { 'Referer': BASE_URL + '/' }
        });
        if (res.ok) {
            let apiTags = res.json();
            if (Array.isArray(apiTags)) {
                apiTags.forEach(t => {
                    if (!tags.some(existing => existing.id === t.id)) {
                        tags.push({ id: t.id, name: t.name });
                    }
                });
            }
        }
    } catch (e) {}

    tags.sort((a, b) => a.name.localeCompare(b.name));

    let data = [];
    tags.forEach(t => {
        data.push({
            title: t.name,
            input: API_URL + '/query?series_type=Comic&orderBy=latest&order=desc&tags_ids=' + encodeURIComponent(JSON.stringify([t.id])),
            script: 'gen.js'
        });
    });

    return Response.success(data);
}
