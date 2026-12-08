<?php

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/../api/research_papers/_common.php';

function expectPaperValidation(bool $condition, string $message): void
{
    if (!$condition) {
        throw new RuntimeException($message);
    }
}

$validPayload = json_decode(
    '{"title":"  Research paper  ","authors":["Author One","Author Two"],'
    . '"publication_year":2025,"publication_name":"Journal",'
    . '"doi":"10.1234/example.paper","abstract":"Summary",'
    . '"paper_url":"https://example.org/paper"}',
    false,
    512,
    JSON_THROW_ON_ERROR
);
$validResult = validateResearchPaperPayload($validPayload);
expectPaperValidation(isset($validResult['data']), 'Valid paper input was rejected.');
expectPaperValidation(
    $validResult['data']['title'] === 'Research paper',
    'Paper title was not normalized.'
);
expectPaperValidation(
    count($validResult['data']['authors']) === 2,
    'Paper authors were not retained.'
);

$invalidPayloads = [
    [
        'payload' => '{"title":" ","authors":["Author"],"publication_year":2025}',
        'field' => 'title',
    ],
    [
        'payload' => '{"title":"Paper","authors":[],"publication_year":2025}',
        'field' => 'authors',
    ],
    [
        'payload' => '{"title":"Paper","authors":["Author"],"publication_year":1800}',
        'field' => 'publication_year',
    ],
    [
        'payload' => '{"title":"Paper","authors":["Author"],"publication_year":2025,'
            . '"paper_url":"javascript:alert(1)"}',
        'field' => 'paper_url',
    ],
    [
        'payload' => '{"title":"Paper","authors":["Author"],"publication_year":2025,'
            . '"doi":"not-a-doi"}',
        'field' => 'doi',
    ],
];

foreach ($invalidPayloads as $case) {
    $payload = json_decode($case['payload'], false, 512, JSON_THROW_ON_ERROR);
    $result = validateResearchPaperPayload($payload);
    expectPaperValidation(
        isset($result['errors'][$case['field']]),
        'Invalid ' . $case['field'] . ' input was accepted.'
    );
}

echo 'Research paper validation tests passed (' . (count($invalidPayloads) + 1) . ").\n";
