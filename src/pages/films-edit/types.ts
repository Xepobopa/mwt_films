import { Film } from "../../entities/film";
import { Person } from "../../entities/person";
import { Postava } from "../../entities/postava";

export type Importance = "hlavná postava" | "vedľajšia postava";

export interface RankModel {
  name: string;
  order: string;
}

export interface PersonModel {
  id: string;
  firstName: string;
  middleName: string;
  lastName: string;
}

export interface CharacterModel {
  characterName: string;
  importance: Importance;
  actor: PersonModel;
}

export interface FilmModel {
  title: string;
  slovakTitle: string;
  year: string;
  imdbID: string;
  rankings: RankModel[];
  directors: PersonModel[];
  characters: CharacterModel[];
}

export function filmToModel(film: Film): FilmModel {
  return {
    title: film.nazov,
    slovakTitle: film.slovenskyNazov,
    
    year: film.rok.toString(), 
    
    imdbID: film.imdbID,

    rankings: Object.entries(film.poradieVRebricku || {}).map(([key, value]) => ({
      name: key,
      order: String(value || 0)
    })),

    directors: film.reziser.map(r => ({
      id: r.id.toString(),
      firstName: r.krstneMeno,
      middleName: r.stredneMeno,
      lastName: r.priezvisko
    })),

    characters: film.postava.map(p => ({
      characterName: p.postava,
      importance: p.dolezitost,
      actor: {
        id: p.herec.id.toString(),
        firstName: p.herec.krstneMeno,
        middleName: p.herec.stredneMeno,
        lastName: p.herec.priezvisko
      }
    }))
  };
}

export function modelToFilm(model: FilmModel, filmId?: number): Film {
  const poradieVRebricku: { [name: string]: number } = {};
  model.rankings.forEach(rank => {
    poradieVRebricku[rank.name] = Number(rank.order);
  });

  const reziseri: Person[] = model.directors.map(dir => 
    new Person(
      Number(dir.id),      
      dir.firstName, 
      dir.middleName || '', 
      dir.lastName
    )
  );

  const postavy: Postava[] = model.characters.map(char => 
    new Postava(
      char.characterName,
      char.importance,
      new Person(
        Number(char.actor.id),
        char.actor.firstName,
        char.actor.middleName || '',
        char.actor.lastName
      )
    )
  );

  return new Film(
    model.title,              
    Number(model.year),        
    model.slovakTitle,         
    model.imdbID,           
    reziseri,                 
    postavy,                   
    poradieVRebricku,       
    filmId                     
  );
}