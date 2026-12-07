<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reservasi Kamar - Hotel Asri Jakarta</title>
    <meta name="description" content="Cek ketersediaan kamar dan lakukan pemesanan langsung secara online di Hotel Asri Jakarta.">
    <link rel="shortcut icon" href="{{ asset('mazer/images/logo/logo-hotel-asri.png') }}" type="image/x-icon">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">

    @viteReactRefresh
    @vite(['resources/css/booking.css', 'resources/js/booking.jsx'])
</head>

<body class="bg-[#F7F9F8] text-[#111815] antialiased selection:bg-[#134E3A] selection:text-white">
    <div id="booking-root"></div>
</body>

</html>
