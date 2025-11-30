package handlers

import (
	"encoding/json"
	"net/http"
	"os"
	"path/filepath"
	"strings"
)

type VideoItem struct {
	Name      string `json:"name"`
	URL       string `json:"url"`
	Thumbnail string `json:"thumbnail"`
}

type LibraryResponse struct {
	Videos []VideoItem `json:"videos"`
}

func HandleLibrary(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	videos := []VideoItem{} // Initialize as empty slice, not nil
	files, err := os.ReadDir("generated_videos")
	if err != nil {
		// If dir doesn't exist, just return empty list
		json.NewEncoder(w).Encode(LibraryResponse{Videos: []VideoItem{}})
		return
	}

	for _, file := range files {
		if !file.IsDir() && strings.HasSuffix(file.Name(), ".mp4") {
			name := file.Name()
			thumbnailName := strings.TrimSuffix(name, ".mp4") + ".png"

			// Check if thumbnail exists, if not generate it (lazy)
			thumbPath := filepath.Join("generated_videos", "thumbnails", thumbnailName)
			if _, err := os.Stat(thumbPath); os.IsNotExist(err) {
				generateThumbnail(filepath.Join("generated_videos", name), strings.TrimSuffix(name, ".mp4"))
			}

			videos = append(videos, VideoItem{
				Name:      name,
				URL:       "/videos/" + name,
				Thumbnail: "/thumbnails/" + thumbnailName,
			})
		}
	}

	json.NewEncoder(w).Encode(LibraryResponse{Videos: videos})
}
