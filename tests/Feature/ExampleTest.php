<?php

test('unauthenticated user is redirected to login', function () {
    $response = $this->get('/dashboard');

    $response->assertRedirect(route('login'));
});

test('login page returns successful response at root', function () {
    $response = $this->get('/');

    $response->assertStatus(200);
});

test('legacy login path redirects to root', function () {
    $response = $this->get('/login');

    $response->assertRedirect(route('login'));
});
