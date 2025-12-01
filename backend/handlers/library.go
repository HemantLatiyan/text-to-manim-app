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

	videos := []VideoItem{}

	// Read Videos
	videoFiles, err := os.ReadDir(filepath.Join("generated_videos", "videos"))
	if err == nil {
		for _, file := range videoFiles {
			if !file.IsDir() && strings.HasSuffix(file.Name(), ".mp4") {
				name := file.Name()
				thumbnailName := strings.TrimSuffix(name, ".mp4") + ".png"

				// Check/Generate thumbnail
				thumbPath := filepath.Join("generated_videos", "thumbnails", thumbnailName)
				if _, err := os.Stat(thumbPath); os.IsNotExist(err) {
					generateThumbnail(filepath.Join("generated_videos", "videos", name), strings.TrimSuffix(name, ".mp4"))
				}

				videos = append(videos, VideoItem{
					Name:      name,
					URL:       "/videos/" + name,
					Thumbnail: "/thumbnails/" + thumbnailName,
				})
			}
		}
	}

	// Read Images
	imageFiles, err := os.ReadDir(filepath.Join("generated_videos", "images"))
	if err == nil {
		for _, file := range imageFiles {
			if !file.IsDir() && strings.HasSuffix(file.Name(), ".png") {
				name := file.Name()
				videos = append(videos, VideoItem{
					Name:      name,
					URL:       "/images/" + name,
					Thumbnail: "/images/" + name, // Image is its own thumbnail
				})
			}
		}
	}

	json.NewEncoder(w).Encode(LibraryResponse{Videos: videos})
}

type RenameRequest struct {
	OldName string `json:"old_name"`
	NewName string `json:"new_name"`
}

func HandleRename(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	if r.Method != http.MethodPost {
		http.Error(w, `{"error": "Method not allowed"}`, http.StatusMethodNotAllowed)
		return
	}

	var req RenameRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, `{"error": "Invalid request body"}`, http.StatusBadRequest)
		return
	}

	if req.OldName == "" || req.NewName == "" {
		http.Error(w, `{"error": "Old name and new name are required"}`, http.StatusBadRequest)
		return
	}

	req.NewName = filepath.Base(req.NewName)

	var subDir string
	if strings.HasSuffix(req.OldName, ".mp4") {
		subDir = "videos"
	} else if strings.HasSuffix(req.OldName, ".png") {
		subDir = "images"
	} else {
		http.Error(w, `{"error": "Unsupported file type"}`, http.StatusBadRequest)
		return
	}

	oldPath := filepath.Join("generated_videos", subDir, req.OldName)
	newPath := filepath.Join("generated_videos", subDir, req.NewName)

	if _, err := os.Stat(oldPath); os.IsNotExist(err) {
		http.Error(w, `{"error": "File not found"}`, http.StatusNotFound)
		return
	}

	if err := os.Rename(oldPath, newPath); err != nil {
		http.Error(w, `{"error": "Failed to rename file"}`, http.StatusInternalServerError)
		return
	}

	// Also rename thumbnail if it exists (only for videos)
	if subDir == "videos" {
		oldThumb := filepath.Join("generated_videos", "thumbnails", strings.TrimSuffix(req.OldName, ".mp4")+".png")
		newThumb := filepath.Join("generated_videos", "thumbnails", strings.TrimSuffix(req.NewName, ".mp4")+".png")
		if _, err := os.Stat(oldThumb); err == nil {
			os.Rename(oldThumb, newThumb)
		}
	}

	json.NewEncoder(w).Encode(map[string]string{"status": "success", "message": "File renamed successfully"})
}

type DeleteRequest struct {
	Name string `json:"name"`
}

func HandleDelete(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	if r.Method != http.MethodPost {
		http.Error(w, `{"error": "Method not allowed"}`, http.StatusMethodNotAllowed)
		return
	}

	var req DeleteRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, `{"error": "Invalid request body"}`, http.StatusBadRequest)
		return
	}

	if req.Name == "" {
		http.Error(w, `{"error": "Name is required"}`, http.StatusBadRequest)
		return
	}

	var subDir string
	if strings.HasSuffix(req.Name, ".mp4") {
		subDir = "videos"
	} else if strings.HasSuffix(req.Name, ".png") {
		subDir = "images"
	} else {
		http.Error(w, `{"error": "Unsupported file type"}`, http.StatusBadRequest)
		return
	}

	path := filepath.Join("generated_videos", subDir, req.Name)
	if err := os.Remove(path); err != nil {
		http.Error(w, `{"error": "Failed to delete file"}`, http.StatusInternalServerError)
		return
	}

	// Also delete thumbnail if it exists (only for videos)
	if subDir == "videos" {
		thumbPath := filepath.Join("generated_videos", "thumbnails", strings.TrimSuffix(req.Name, ".mp4")+".png")
		os.Remove(thumbPath)
	}

	json.NewEncoder(w).Encode(map[string]string{"status": "success", "message": "File deleted successfully"})
}
