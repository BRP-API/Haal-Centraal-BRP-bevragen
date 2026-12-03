const gezagWireMockUrl = 'http://localhost:5020';
const gezagEndpointPath = '/api/v1/opvragenBevoegdheidTotGezag';

/**
 * Bouwt een WireMock response template dat uit de gegeven gezag dataset alleen de personen teruggeeft
 * waarvan het burgerservicenummer in de request body voorkomt (gedrag van de voormalige gezag-mock).
 */
function createFilterOpBsnTemplate(gezag) {
    return `{{#parseJson 'gezag'}}${JSON.stringify(gezag)}{{/parseJson}}` +
        `{{#assign 'filter'}}$[?(@.burgerservicenummer in {{{toJson (jsonPath request.body '$.burgerservicenummer')}}})]{{/assign}}` +
        // spatie vóór de laatste '}' is nodig, anders leest Handlebars '}}}}'
        `{"personen":{{{toJson (jsonPath gezag filter)}}} }`;
}

function createGezagStub(gezag, delayInMs) {
    return {
        name: 'gezag API - scenario data',
        priority: 1,
        request: {
            method: 'POST',
            urlPath: gezagEndpointPath
        },
        response: {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
            body: createFilterOpBsnTemplate(gezag),
            fixedDelayMilliseconds: delayInMs
        }
    };
}

async function postToWireMockAdmin(path, body) {
    const response = await fetch(`${gezagWireMockUrl}/__admin${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
    });

    if (!response.ok) {
        throw new Error(`WireMock admin call ${path} mislukt: ${response.status} ${await response.text()}`);
    }
}

async function registreerGezagStub(context) {
    if (context.gezag === undefined && context.gezagDelayInMs === undefined) {
        return;
    }

    await postToWireMockAdmin('/mappings', createGezagStub(context.gezag ?? [], context.gezagDelayInMs));
}

/**
 * Herstelt WireMock naar de statische mappings (.docker/wiremock/mappings) en leegt de request journal.
 */
async function resetGezagStubs() {
    await postToWireMockAdmin('/reset');
}

module.exports = { registreerGezagStub, resetGezagStubs };
