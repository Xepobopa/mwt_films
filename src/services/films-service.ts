import { inject, Injectable } from '@angular/core';
import { catchError, Observable } from 'rxjs';
import { Film } from '../entities/film';
import { HttpClient, HttpParams } from '@angular/common/http';

import { UsersService } from './users-service';
import { environment } from '../environments/environment.development';

// @Injectable({
//   providedIn: 'root',
// })
@Injectable() // nepíšeme providedIn, vytvorí sa nová service pre každý Films komponent, vďaka jeho providers sekcii
export class FilmsService {
  http = inject(HttpClient);
  usersService = inject(UsersService);
  url = environment.restServerUrl;
  url_films = this.url + 'films/'

  get token() {
    return this.usersService.token;
  }

  getTokenHeader(): {[header:string]: string} | undefined {
    if (this.token) {
      return {'X-Auth-Token': this.token}
    }
    return undefined;
  }

  getFilms(orderBy?:string, descending?: boolean, indexFrom?: number, indexTo?: number, search?: string): Observable<FilmsResponse> {
    let httpParams: HttpParams = new HttpParams();
    if (orderBy) httpParams = httpParams.set('orderBy', orderBy);
    if (descending) httpParams = httpParams.set('descending', descending);
    if (! Number.isNaN(Number(indexFrom))) httpParams = httpParams.set('indexFrom', indexFrom!);
    if (indexTo) httpParams = httpParams.set('indexTo', indexTo);
    if (search) httpParams = httpParams.set('search', search);
    // let options = { params: httpParams, headers: this.getTokenHeader()};
    let options = { params: httpParams};
    return this.http.get<FilmsResponse>(this.url_films, options);
  }
  
  // create / update
  saveFilm(film: Film): Observable<Film> {
    console.log("To save: ", film)
    return this.http.post<Film>(this.url_films, film)
  }
  
  getFilm(id: number): Observable<Film> {
    return this.http.get<Film>(this.url_films + id)
  }
  
  deleteFilm(id: number): Observable<Film> {
    return this.http.delete<Film>(this.url_films + id)
  }
}

export interface FilmsResponse {
  items: Film[],
  totalCount: number
}

export class FilmsQuery {
  constructor(
    public orderBy?:string, 
    public descending?: boolean, 
    public indexFrom?: number, 
    public indexTo?: number, 
    public search?: string
  ){}
}