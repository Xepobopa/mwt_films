import {
  AfterViewInit,
  Component,
  computed,
  inject,
  OnInit,
  Query,
  signal,
  viewChild,
} from '@angular/core';
import { MaterialModule } from '../../modules/material-module';
import { FilmsQuery, FilmsService } from '../../services/films-service';
import { UsersService } from '../../services/users-service';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  CharacterModel,
  FilmModel,
  filmToModel,
  modelToFilm,
  PersonModel,
  RankModel,
} from './types';
import { MatCardModule } from '@angular/material/card';
import { MatInputModule } from '@angular/material/input';
import {
  form,
  required,
  minLength,
  pattern,
  min,
  max,
  applyEach,
  FormField,
} from '@angular/forms/signals';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

@Component({
  selector: 'app-film-edit',
  standalone: true,
  imports: [
    MaterialModule,
    MatCardModule,
    RouterLink,
    MatInputModule,
    FormField,
    MatSnackBarModule,
  ],
  templateUrl: './films-edit.html',
  styleUrl: './films-edit.scss',
  providers: [FilmsService], // vypýtame si, aby sa vytvoril service, ktorý nemá globálny charakter
})
export default class FilmEdit implements OnInit {
  usersService = inject(UsersService);
  filmsService = inject(FilmsService);
  route = inject(ActivatedRoute);
  snackBar = inject(MatSnackBar);

  filmId: string | null = null;
  isEditable = signal(false);
  isLoading = signal(true);
  error = signal<string | null>(null);

  titleError = signal<string | null>('Error here');

  filmModel = signal<FilmModel>({
    title: "",
    slovakTitle: "",
    year: "",
    imdbID: "",
    rankings: [],
    directors: [],
    characters: [],
  } as FilmModel);
  title = computed(() => {
    if (!this.isEditable()) {
      return 'Create new Film';
    }

    return this.filmModel().title;
  });

  filmForm = form(this.filmModel, (schemaPath) => {
    required(schemaPath.title, { message: 'Film title is required.' });
    minLength(schemaPath.title, 2, { message: 'Title must contain at least 2 characters.' });

    required(schemaPath.slovakTitle, { message: 'Slovak title is required.' });

    required(schemaPath.year, { message: 'Release year is required.' });
    min(schemaPath.year, 1800, { message: 'Year cannot be earlier than 1800.' });
    max(schemaPath.year, new Date().getFullYear(), { message: 'Year is too far in the future.' });

    required(schemaPath.imdbID, { message: 'IMDB ID is required.' });
    pattern(schemaPath.imdbID, /^tt\d{7,9}$/, {
      message: 'IMDB ID must be in the format tt0050083.',
    });

    minLength(schemaPath.directors, 1, { message: 'Add at least one director.' });
    applyEach(schemaPath.directors, (director) => {
      required(director.firstName, { message: "Director's first name is required." });
      // required(director.middleName, { message: "Director's middle name is required." });
      required(director.lastName, { message: "Director's last name is required." });
    });

    applyEach(schemaPath.rankings, (rank) => {
      required(rank.name, { message: 'Ranking name is required.' });
      required(rank.order, { message: 'Order is required.' });
      min(rank.order, 1, { message: 'Order must be a positive number.' });
    });

    minLength(schemaPath.characters, 1, { message: 'Add at least one character.' });
    applyEach(schemaPath.characters, (character) => {
      required(character.characterName, { message: 'Character name is required.' });
      required(character.importance, { message: 'Character importance is required.' });

      required(character.actor.firstName, { message: "Actor's first name is required." });
      required(character.actor.lastName, { message: "Actor's last name is required." });
    });
  });

  // useEffect, load film if page is editable
  constructor() {
    console.log('test');
  }

  ngOnInit(): void {
    this.filmId = this.route.snapshot.paramMap.get('id');
    this.isEditable.set(this.filmId != null);

    // load searched film if editable
    if (this.isEditable()) {
      this.filmsService.getFilm(Number(this.filmId)).subscribe({
        next: (res) => {
          this.filmModel.set(filmToModel(res));
          this.isLoading.set(false);
        },
        error: (err) => {
          this.error.set(`Failed to load the film with provided id: ${this.filmId}`);
          this.isLoading.set(false);
        },
      });
    } else {
      this.isLoading.set(false);
    }
  }

  updateField(field: keyof FilmModel, value: string) {
    this.filmModel.update((m) => ({ ...m, [field]: value }));
  }

  // Rankings
  removeScore(name: string) {
    this.filmModel.update((m) => ({ ...m, rankings: m.rankings.filter((r) => r.name !== name) }));
  }

  addScore() {
    const newScore: RankModel = {
      name: '',
      order: '',
    };
    this.filmModel.update((m) => ({ ...m, rankings: [...m.rankings, newScore] }));
  }

  updateScore(name: string, field: keyof RankModel, value: string) {
    this.filmModel.update((m) => ({
      ...m,
      rankings: m.rankings.map((r) => (r.name === name ? { ...r, [field]: value } : r)),
    }));
  }

  // Director
  addDirector() {
    const newDirector: PersonModel = {
      id: Date.now().toString(),
      firstName: '',
      middleName: '',
      lastName: '',
    };
    this.filmModel.update((m) => ({ ...m, directors: [...m.directors, newDirector] }));
  }

  removeDirector(id: string) {
    this.filmModel.update((m) => ({ ...m, directors: m.directors.filter((d) => d.id !== id) }));
  }

  // updateDirector(id: string, field: keyof PersonModel, value: string) {
  //   this.filmModel.update((m) => ({
  //     ...m,
  //     directors: m.directors.map((d) => (d.id === id ? { ...d, [field]: value } : d)),
  //   }));
  // }

  addCharacter() {
    const newChar: CharacterModel = {
      characterName: '',
      importance: 'vedľajšia postava',
      actor: { id: Date.now().toString(), firstName: '', middleName: '', lastName: '' },
    };
    this.filmModel.update((m) => ({ ...m, characters: [...m.characters, newChar] }));
  }

  // updateCharacter(index: number, field: keyof CharacterModel, value: any) {
  //   this.filmModel.update((m) => {
  //     const newChars = [...m.characters];
  //     newChars[index] = { ...newChars[index], [field]: value };
  //     return { ...m, characters: newChars };
  //   });
  // }

  // updateActor(charIndex: number, field: keyof PersonModel, value: string) {
  //   this.filmModel.update((m) => {
  //     const newChars = [...m.characters];
  //     newChars[charIndex].actor = { ...newChars[charIndex].actor, [field]: value };
  //     return { ...m, characters: newChars };
  //   });
  // }

  removeCharacter(index: number) {
    this.filmModel.update((m) => ({
      ...m,
      characters: m.characters.filter((_, i) => i !== index),
    }));
  }

  // Валидация (пример)
  isFormValid = computed(() => {
    const m = this.filmModel();
    return m.title.length > 0 && m.directors.length > 0;
  });

  private messageUpdateSuccess() {
    this.snackBar.open('Film updated successful!', 'Close', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
    });
  }
  private messageCreateSuccess() {
    this.snackBar.open('Film created successful!', 'Close', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
    });
  }
  private messageError(e: string) {
    this.snackBar.open('Error: ' + e, 'Close', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
    });
  }

  save() {
    console.log('model:', this.filmModel());
    this.filmsService.saveFilm(
      modelToFilm(this.filmModel(), Number(this.filmId) || undefined)
    ).subscribe({
      next: () => {
        this.isEditable() ? this.messageUpdateSuccess() : this.messageCreateSuccess()
      },
      error: (err) => {
        this.messageError(String(err));
      },
    });
  }
}
