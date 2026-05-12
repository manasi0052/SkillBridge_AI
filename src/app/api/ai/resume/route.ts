import { NextResponse } from 'next/server';
import { analyzeResume } from '@/lib/ai';

export async function POST(request: Request) {
  try {
    const { resumeText } = await request.json();
    
    if (!resumeText) {
      return NextResponse.json({ success: false, error: 'Resume text is required' }, { status: 400 });
    }

    const analysis = await analyzeResume(resumeText);
    
    return NextResponse.json({ success: true, data: analysis });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to analyze resume' }, { status: 500 });
  }
}
