package main

import (
	"log"
	"net/http"
	"os"
	"path/filepath"

	"groupiepersso/internal/handlers"

	"github.com/joho/godotenv"
)

func securityHeaders(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {

		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
		w.Header().Set("Content-Security-Policy",
			"default-src 'self'; "+
			"img-src 'self' https://groupietrackers.herokuapp.com https:; "+
			"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "+
			"font-src 'self' https://fonts.gstatic.com; "+
			"connect-src 'self' https://groupietrackers.herokuapp.com; "+
			"script-src 'self' 'unsafe-inline'",
		)
		w.Header().Set("Referrer-Policy", "no-referrer")

		next.ServeHTTP(w, r)
	})
}

func main() {
	godotenv.Load()
	InitDatabase()
	handlers.SetupStaticRoutes(filepath.Join("web", "static"))
	handlers.SetupTemplateRoutes()
	http.HandleFunc("/api/artists-proxy", handlers.ProxyHandler("http://groupietrackers.herokuapp.com/api/artists"))
	http.HandleFunc("/api/locations-proxy", handlers.ProxyHandler("http://groupietrackers.herokuapp.com/api/locations"))
	http.HandleFunc("/api/dates-proxy", handlers.ProxyHandler("http://groupietrackers.herokuapp.com/api/dates"))
	http.HandleFunc("/api/relations-proxy", handlers.ProxyHandler("http://groupietrackers.herokuapp.com/api/relation"))
	http.HandleFunc("/api/register", handlers.HandleRegister)
	http.HandleFunc("/api/login", handlers.HandleLogin)
	//http.HandleFunc("/favorites", favoritesPage)
	//http.HandleFunc("/favorites/add", addFavorite)
	//http.HandleFunc("/favorites/remove", removeFavorite)
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("Starting server on :%s — open http://localhost:%s/", port, port)
	handler := securityHeaders(http.DefaultServeMux)
	log.Fatal(http.ListenAndServe(":"+port, handler))
}
