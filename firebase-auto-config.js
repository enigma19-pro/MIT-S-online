(function (window) {
    'use strict';

    // Configuración pública de la aplicación MIT'S Online.
    // Firebase usa esta información en el cliente; la autorización real
    // continúa controlada por Authentication y database.rules.json.
    window.FIREBASE_CONFIG = Object.freeze({
        apiKey: "AIzaSyBit2P35BaCdMoROkAmQ-r0rc1XHVH3B6c",
        authDomain: "mit-s-online.firebaseapp.com",
        databaseURL: "https://mit-s-online-default-rtdb.firebaseio.com/",
        projectId: "mit-s-online",
        storageBucket: "mit-s-online.firebasestorage.app",
        messagingSenderId: "262815603260",
        appId: "1:262815603260:web:e8e80961ee8a92fe648139",
        measurementId: "G-FQT1PGM9SW"
    });
}(window));
