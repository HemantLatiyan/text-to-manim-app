package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"text-to-manim/handlers"
	"time"

	"github.com/rs/cors"
)

func main() {
	// Create required directories
	os.MkdirAll("generated_videos/videos", 0755)
	os.MkdirAll("generated_videos/images", 0755)
	os.MkdirAll("generated_videos/thumbnails", 0755)
	os.MkdirAll("temp_code", 0755)

	mux := http.NewServeMux()

	// Static file serving
	videoFs := http.FileServer(http.Dir("generated_videos/videos"))
	mux.Handle("/videos/", http.StripPrefix("/videos/", videoFs))

	imageFs := http.FileServer(http.Dir("generated_videos/images"))
	mux.Handle("/images/", http.StripPrefix("/images/", imageFs))

	thumbFs := http.FileServer(http.Dir("generated_videos/thumbnails"))
	mux.Handle("/thumbnails/", http.StripPrefix("/thumbnails/", thumbFs))

	// API Endpoints
	mux.HandleFunc("/api/chat", handlers.HandleChat)
	mux.HandleFunc("/api/render", handlers.HandleRender)
	mux.HandleFunc("/api/library", handlers.HandleLibrary)
	mux.HandleFunc("/api/library/rename", handlers.HandleRename)
	mux.HandleFunc("/api/library/delete", handlers.HandleDelete)
	mux.HandleFunc("/api/enhance", handlers.HandleEnhance)
	mux.HandleFunc("/", handleRoot)

	// CORS setup
	c := cors.New(cors.Options{
		AllowedOrigins:   []string{"*"},
		AllowedMethods:   []string{"GET", "POST", "OPTIONS"},
		AllowedHeaders:   []string{"*"},
		AllowCredentials: true,
	})

	handler := c.Handler(mux)

	port := os.Getenv("PORT")
	if port == "" {
		port = "8000"
	}

	srv := &http.Server{
		Addr:    ":" + port,
		Handler: handler,
	}

	// Graceful shutdown
	go func() {
		log.Printf("Server starting on port %s...", port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("listen: %s\n", err)
		}
	}()

	// Wait for interrupt signal to gracefully shutdown the server with
	// a timeout of 5 seconds.
	quit := make(chan os.Signal, 1)
	// kill (no param) default send syscall.SIGTERM
	// kill -2 is syscall.SIGINT
	// kill -9 is syscall.SIGKILL but can't be caught, so don't need to add it
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	log.Println("Shutting down server...")

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := srv.Shutdown(ctx); err != nil {
		log.Fatal("Server forced to shutdown: ", err)
	}

	log.Println("Server exiting")
}

func handleRoot(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Write([]byte(`{"message": "Text-to-Manim Go API is running"}`))
}
