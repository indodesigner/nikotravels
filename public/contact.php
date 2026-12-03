<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['message' => 'Method not allowed']);
    exit;
}

/**
 * Load secrets from contact-config.php (outside webroot preferred, or inside
 * webroot protected by .htaccess) with fallback to server environment vars.
 */
$config = [];
$configCandidates = [
    dirname(__DIR__) . '/contact-config.php',
    __DIR__ . '/contact-config.php',
];
foreach ($configCandidates as $candidate) {
    if (is_file($candidate) && is_readable($candidate)) {
        $loaded = require $candidate;
        if (is_array($loaded)) {
            $config = $loaded;
            break;
        }
    }
}

$sendgridApiKey = trim((string) ($config['SENDGRID_API_KEY'] ?? ''));
if ($sendgridApiKey === '') {
    $envVal = getenv('SENDGRID_API_KEY');
    $sendgridApiKey = is_string($envVal) ? trim($envVal) : '';
}

$recaptchaSecret = trim((string) ($config['GOOGLE_RECAPTCHA_SECRET_KEY'] ?? ''));
if ($recaptchaSecret === '') {
    $envVal = getenv('GOOGLE_RECAPTCHA_SECRET_KEY');
    $recaptchaSecret = is_string($envVal) ? trim($envVal) : '';
}

// Per-IP file-based rate limiting: 5 requests per 10 minutes
$rateLimitWindow = 600;
$rateLimitMax = 5;

$forwarded = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? '';
$clientIp = '';
if ($forwarded !== '') {
    $parts = explode(',', $forwarded);
    $clientIp = trim($parts[0]);
}
if ($clientIp === '') {
    $clientIp = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
}

$rateFile = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR)
    . DIRECTORY_SEPARATOR
    . 'nikotravels_rl_' . hash('sha256', $clientIp) . '.json';

$now = time();
$fp = @fopen($rateFile, 'c+');
if ($fp !== false) {
    if (flock($fp, LOCK_EX)) {
        $raw = stream_get_contents($fp);
        $timestamps = json_decode($raw ?: '[]', true);
        if (!is_array($timestamps)) {
            $timestamps = [];
        }
        $timestamps = array_values(array_filter(
            $timestamps,
            static fn ($ts) => is_int($ts) && ($now - $ts) < $rateLimitWindow
        ));

        if (count($timestamps) >= $rateLimitMax) {
            flock($fp, LOCK_UN);
            fclose($fp);
            http_response_code(429);
            echo json_encode(['message' => 'Too many requests. Please try again later.']);
            exit;
        }

        $timestamps[] = $now;
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($timestamps));
        fflush($fp);
        flock($fp, LOCK_UN);
    }
    fclose($fp);
}

// Parse JSON body
$rawBody = file_get_contents('php://input');
$body = json_decode($rawBody ?: '', true);
if (!is_array($body)) {
    http_response_code(400);
    echo json_encode(['message' => 'Invalid JSON payload']);
    exit;
}

// Honeypot check
$honeypot = isset($body['website']) ? trim((string) $body['website']) : '';
if ($honeypot !== '') {
    http_response_code(200);
    echo json_encode(['message' => 'Email sent successfully']);
    exit;
}

// Server-side validation (mirrors utils/validate.js)
$name = isset($body['name']) && is_string($body['name']) ? trim($body['name']) : '';
$countryCode = isset($body['countryCode']) && is_string($body['countryCode']) ? trim($body['countryCode']) : '';
$phoneRaw = isset($body['phone']) && is_string($body['phone']) ? $body['phone'] : '';
$phoneNormalized = preg_replace('/[\s()\-]/', '', $phoneRaw) ?? '';
$email = isset($body['email']) && is_string($body['email']) ? trim($body['email']) : '';
$date = isset($body['date']) && is_string($body['date']) ? trim($body['date']) : '';
$noOfAdults = $body['noOfAdults'] ?? null;
$noOfChildren = $body['noOfChildren'] ?? 0;
$selectedPackageName = isset($body['selectedPackageName']) && is_string($body['selectedPackageName'])
    ? trim($body['selectedPackageName'])
    : '';
$selectedPackageSlug = isset($body['selectedPackageSlug']) && is_string($body['selectedPackageSlug'])
    ? trim($body['selectedPackageSlug'])
    : '';
$message = isset($body['message']) && is_string($body['message']) ? trim($body['message']) : '';
$captchaToken = isset($body['captchaToken']) && is_string($body['captchaToken']) ? $body['captchaToken'] : '';

$errors = [];
if ($name === '') {
    $errors['name'] = 'Name is required';
}
if ($phoneNormalized === '') {
    $errors['phone'] = 'Phone number is required';
} elseif (!preg_match('/^\d{10,11}$/', $phoneNormalized)) {
    $errors['phone'] = 'Invalid phone number. Please enter a 10 to 11-digit number.';
}
if ($email === '') {
    $errors['email'] = 'Email is required';
} elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Invalid email address';
}
if ($date === '') {
    $errors['date'] = 'Please pick a date';
}

$adultsValid = ($noOfAdults === '10+')
    || ($noOfAdults !== '' && $noOfAdults !== null && is_numeric($noOfAdults) && (float) $noOfAdults >= 1);
if (!$adultsValid) {
    $errors['noOfAdults'] = 'Number of travelers required';
}

if (!empty($errors)) {
    http_response_code(400);
    echo json_encode(['message' => 'Validation failed', 'errors' => $errors]);
    exit;
}

// Verify Google reCAPTCHA v3
if ($recaptchaSecret !== '') {
    if ($captchaToken === '') {
        http_response_code(400);
        echo json_encode(['message' => 'Please complete the reCAPTCHA check.']);
        exit;
    }

    $ch = curl_init('https://www.google.com/recaptcha/api/siteverify');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query([
            'secret' => $recaptchaSecret,
            'response' => $captchaToken,
            'remoteip' => $clientIp !== 'unknown' ? $clientIp : '',
        ]),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 10,
    ]);
    $verifyRaw = curl_exec($ch);
    $verifyStatus = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($verifyRaw === false || $verifyStatus < 200 || $verifyStatus >= 300) {
        http_response_code(500);
        echo json_encode(['message' => 'Could not verify reCAPTCHA.']);
        exit;
    }

    $verifyData = json_decode($verifyRaw, true);
    if (!is_array($verifyData) || empty($verifyData['success'])) {
        http_response_code(400);
        echo json_encode(['message' => 'reCAPTCHA verification failed. Please try again.']);
        exit;
    }
    if (isset($verifyData['score']) && is_numeric($verifyData['score']) && (float) $verifyData['score'] < 0.5) {
        http_response_code(400);
        echo json_encode(['message' => 'Submission blocked by spam protection. Please try again.']);
        exit;
    }
    if (!empty($verifyData['action']) && $verifyData['action'] !== 'contact') {
        http_response_code(400);
        echo json_encode(['message' => 'reCAPTCHA verification failed. Please try again.']);
        exit;
    }
}

if ($sendgridApiKey === '') {
    error_log('Niko Travels contact.php: SENDGRID_API_KEY is not configured');
    http_response_code(500);
    echo json_encode(['message' => 'Failed to send enquiry. Please try again later.']);
    exit;
}

// Build SendGrid email payload
$safeSubjectName = preg_replace('/[\r\n]+/', ' ', $name) ?? $name;
$packageName = $selectedPackageName !== '' ? $selectedPackageName : 'Not specified';
$packageLink = $selectedPackageSlug !== ''
    ? 'https://www.nikotravels.com/packages/' . rawurlencode($selectedPackageSlug)
    : 'N/A';

$emailText = implode("\n", [
    "Name: {$name}",
    "Phone: ({$countryCode}) {$phoneRaw}",
    "Email: {$email}",
    "Interested Package: {$packageName}",
    "Link to Pack: {$packageLink}",
    "Preferred Date: {$date}",
    "No of Adults: {$noOfAdults}",
    "No of Children: " . ($noOfChildren !== null && $noOfChildren !== '' ? $noOfChildren : 0),
    "Message: {$message}",
]);

$sgPayload = [
    'personalizations' => [
        [
            'to' => [
                ['email' => 'webdesigner@indocosmo.com'],
                ['email' => 'sales@niko-inn.com'],
                ['email' => 'digitalmarketing@indocosmo.com'],
            ],
            'subject' => "New Enquiry from {$safeSubjectName}",
        ],
    ],
    'from' => ['email' => 'webdesigner@indocosmo.com'],
    'reply_to' => ['email' => $email, 'name' => $safeSubjectName],
    'content' => [
        [
            'type' => 'text/plain',
            'value' => $emailText,
        ],
    ],
];

$ch = curl_init('https://api.sendgrid.com/v3/mail/send');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_HTTPHEADER => [
        'Authorization: Bearer ' . $sendgridApiKey,
        'Content-Type: application/json',
    ],
    CURLOPT_POSTFIELDS => json_encode($sgPayload),
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 15,
]);
$sgResponse = curl_exec($ch);
$sgStatus = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
$sgError = curl_error($ch);
curl_close($ch);

if ($sgResponse === false || $sgStatus < 200 || $sgStatus >= 300) {
    error_log("Niko Travels SendGrid error ({$sgStatus}): {$sgError} {$sgResponse}");
    http_response_code(500);
    echo json_encode(['message' => 'Failed to send enquiry. Please try again later.']);
    exit;
}

http_response_code(200);
echo json_encode(['message' => 'Email sent successfully']);
