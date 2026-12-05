import type { Endpoint } from './types';

export const ENDPOINTS: Endpoint[] = [
    {
        id: 'id-card',
        name: 'ID card OCR',
        method: 'POST',
        path: '/api/id-card-ocr',
        desc: 'Upload an ID card image. Returns the lines of text and the ID card fields.',
        steps: ['Uploading the image', 'Finding text regions', 'Reading Khmer text', 'Extracting card fields'],
    },
    {
        id: 'passport',
        name: 'Passport OCR',
        method: 'POST',
        path: '/api/passport-ocr',
        desc: 'Upload a passport page. Returns the lines of text and the passport fields.',
        steps: ['Uploading the image', 'Finding text regions', 'Reading text', 'Extracting passport fields'],
    },
]