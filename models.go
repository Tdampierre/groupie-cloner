package main

import "gorm.io/gorm"

type Favorite struct {
	gorm.Model        // -> ID, CreatedAt, UpdatedAt, DeletedAt
	ArtistID   int    // -> L'ID de l'artiste (API)
	ArtistName string // -> Le nom de l'artiste
}
