import { formatDate } from '@angular/common';
import { Injectable } from '@angular/core';
import { AbstractControl, FormArray, FormGroup } from '@angular/forms';
import { ConstantExtension } from '../constants/constant-extension';

const DATE_LENGTH = 10;
const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

export type ScoreTone = 'pass' | 'review' | 'reject';

@Injectable({ providedIn: 'root' })
export class HelperService {
  isEmpty(value: string | null | undefined): boolean {
    return !value?.trim();
  }

  initials(name: string): string {
    return name.split(' ').slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();
  }

  formatTime(totalSeconds: number): string {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = Math.floor(totalSeconds % 60);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  scoreTone(score: number): ScoreTone {
    if (score >= ConstantExtension.STRONG_SCORE) {
      return 'pass';
    }
    return score >= ConstantExtension.AVERAGE_SCORE ? 'review' : 'reject';
  }

  /** The local calendar day, as yyyy-MM-dd. Accepts a plain date or a full timestamp. */
  toDay(value: string): string {
    return value.length === DATE_LENGTH ? value : formatDate(value, 'yyyy-MM-dd', 'en-US');
  }

  daysSince(value: string): number {
    const start = new Date(`${this.toDay(value)}T00:00`);
    const today = new Date(`${this.toDay(new Date().toISOString())}T00:00`);
    return Math.round((today.getTime() - start.getTime()) / MS_PER_DAY);
  }

  timeAgo(value: string): string {
    const days = this.daysSince(value);
    if (value.length > DATE_LENGTH && days <= 0) {
      const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / MS_PER_MINUTE));
      if (minutes < 1) {
        return 'Just now';
      }
      return minutes < 60 ? `${minutes} min ago` : `${Math.floor(minutes / 60)} h ago`;
    }
    if (days <= 0) {
      return 'Today';
    }
    return days === 1 ? 'Yesterday' : `${days} days ago`;
  }

  /** Such as: Thu, 17 Dec at 9:00 AM */
  formatWhen(value: string | Date): string {
    return `${formatDate(value, 'EEE, d MMM', 'en-US')} at ${formatDate(value, 'h:mm a', 'en-US')}`;
  }

  formatLakh(amount: number | null): string {
    return amount === null ? 'Not given' : `₹${amount} lakh`;
  }

  formatYears(years: number): string {
    if (years === 0) {
      return 'Fresher';
    }
    return `${years} ${years === 1 ? 'year' : 'years'}`;
  }

  /** One of six colours. The same name always gets the same one. */
  toneOf(name: string): number {
    const sum = [...name].reduce((total, letter) => total + letter.charCodeAt(0), 0);
    return (sum % ConstantExtension.TONE_COUNT) + 1;
  }

  /** Marks every field so NG-Zorro shows its error text. */
  showErrors(control: AbstractControl): void {
    if (control instanceof FormGroup || control instanceof FormArray) {
      Object.values(control.controls).forEach((child: AbstractControl) => this.showErrors(child));
      return;
    }
    control.markAsDirty();
    control.updateValueAndValidity();
  }

  toSlug(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
}
