
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useLocalization } from '../../hooks/useLocalization';

interface Exercise {
    id: number;
    title: string;
    description: string;
    gifUrl: string;
}

interface WorkoutExercise {
    exerciseId: number;
    duration: number; // in seconds
}

interface WorkoutPlan {
    id: number;
    title: string;
    description: string;
    exercises: WorkoutExercise[];
}

const ExerciseView: React.FC = () => {
    const { t } = useLocalization();
    const [activePlan, setActivePlan] = useState<WorkoutPlan | null>(null);
    const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
    const [timeLeft, setTimeLeft] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [completed, setCompleted] = useState(false);

    const exercises = useMemo<Exercise[]>(() => [
        { id: 1, title: t('exercise1Title'), description: t('exercise1Desc'), gifUrl: 'https://upload.wikimedia.org/wikipedia/commons/2/27/Jumping_Jacks.gif' },
        { id: 2, title: t('exercise2Title'), description: t('exercise2Desc'), gifUrl: 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Squats.gif' },
        { id: 3, title: t('exercise3Title'), description: t('exercise3Desc'), gifUrl: 'https://upload.wikimedia.org/wikipedia/commons/4/4d/Cat-Cow.gif' },
        { id: 4, title: t('exercise4Title'), description: t('exercise4Desc'), gifUrl: 'https://upload.wikimedia.org/wikipedia/commons/f/f3/Push-up.gif' },
        { id: 5, title: t('exercise5Title'), description: t('exercise5Desc'), gifUrl: 'https://upload.wikimedia.org/wikipedia/commons/e/e2/Lunge.gif' },
        { id: 6, title: t('exercise6Title'), description: t('exercise6Desc'), gifUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/58/Plank.gif' },
        { id: 7, title: t('exercise7Title'), description: t('exercise7Desc'), gifUrl: 'https://hips.hearstapps.com/hmg-prod/images/workouts/2016/03/glutebridge-1457102559.gif' },
        { id: 8, title: t('exercise8Title'), description: t('exercise8Desc'), gifUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/93/High-knees.gif' },
        { id: 9, title: t('exercise9Title'), description: t('exercise9Desc'), gifUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/37/Butt_Kicks.gif' },
        { id: 10, title: t('exercise10Title'), description: t('exercise10Desc'), gifUrl: 'https://upload.wikimedia.org/wikipedia/commons/e/ed/Arm_Circles.gif' },
        { id: 11, title: t('exercise11Title'), description: t('exercise11Desc'), gifUrl: 'https://upload.wikimedia.org/wikipedia/commons/0/07/Standing_Twist.gif' },
    ], [t]);

    const workoutPlans = useMemo<WorkoutPlan[]>(() => [
        {
            id: 1,
            title: t('workout1Title'),
            description: t('workout1Desc'),
            exercises: [
                { exerciseId: 8, duration: 30 },
                { exerciseId: 1, duration: 30 },
                { exerciseId: 9, duration: 30 },
                { exerciseId: 2, duration: 45 },
            ],
        },
        {
            id: 2,
            title: t('workout2Title'),
            description: t('workout2Desc'),
            exercises: [
                { exerciseId: 10, duration: 30 },
                { exerciseId: 11, duration: 45 },
                { exerciseId: 3, duration: 60 },
            ],
        },
    ], [t]);

    // Timer Logic
    useEffect(() => {
        let interval: any;
        if (activePlan && !isPaused && !completed && timeLeft > 0) {
            interval = setInterval(() => {
                setTimeLeft((prev) => prev - 1);
            }, 1000);
        } else if (timeLeft === 0 && activePlan && !completed) {
            handleNextExercise();
        }
        return () => clearInterval(interval);
    }, [activePlan, isPaused, completed, timeLeft]);

    const startWorkout = (plan: WorkoutPlan) => {
        setActivePlan(plan);
        setCurrentExerciseIndex(0);
        setTimeLeft(plan.exercises[0].duration);
        setIsPaused(false);
        setCompleted(false);
    };

    const handleNextExercise = () => {
        if (!activePlan) return;
        if (currentExerciseIndex < activePlan.exercises.length - 1) {
            const nextIndex = currentExerciseIndex + 1;
            setCurrentExerciseIndex(nextIndex);
            setTimeLeft(activePlan.exercises[nextIndex].duration);
        } else {
            setCompleted(true);
        }
    };

    const stopWorkout = () => {
        setActivePlan(null);
        setCompleted(false);
    };
    
    const getCurrentExerciseDetails = () => {
        if (!activePlan) return null;
        const currentWorkoutExercise = activePlan.exercises[currentExerciseIndex];
        return exercises.find(ex => ex.id === currentWorkoutExercise.exerciseId);
    };

    const currentExercise = getCurrentExerciseDetails();
    
    // Helper to determine timer visual state
    const getTimerClasses = (time: number) => {
        const base = "absolute top-2 right-2 px-3 py-1 rounded-full text-lg font-mono font-bold shadow-sm transition-all duration-300";
        if (time <= 5) return `${base} bg-red-600 bg-opacity-90 text-white animate-pulse scale-110`;
        if (time <= 10) return `${base} bg-yellow-500 bg-opacity-90 text-white`;
        return `${base} bg-black bg-opacity-60 text-white`;
    };

    // Render the Active Workout Modal
    const renderWorkoutPlayer = () => {
        if (!activePlan) return null;

        return (
            <div className="fixed inset-0 z-50 bg-gray-900 bg-opacity-95 flex flex-col items-center justify-center p-4 animate-fade-in-scale">
                <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-full">
                    {/* Header */}
                    <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-750">
                        <div>
                             <h3 className="text-lg font-bold text-gray-800 dark:text-white">{activePlan.title}</h3>
                             {!completed && <p className="text-xs text-gray-500">Exercise {currentExerciseIndex + 1} of {activePlan.exercises.length}</p>}
                        </div>
                        <button onClick={stopWorkout} className="text-gray-500 hover:text-red-500 transition-colors">
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                    </div>

                    {/* Content */}
                    <div className="flex-grow flex flex-col items-center justify-center p-6 text-center">
                        {completed ? (
                            <div className="py-10 animate-fade-in-scale">
                                <div className="text-6xl mb-4 animate-bounce">🎉</div>
                                <h2 className="text-3xl font-bold text-green-500 mb-2">Workout Complete!</h2>
                                <p className="text-gray-600 dark:text-gray-300">Great job staying active today.</p>
                                <button onClick={stopWorkout} className="mt-8 bg-green-500 text-white px-8 py-3 rounded-full font-bold hover:bg-green-600 transition-all transform hover:scale-105 shadow-lg">
                                    Finish
                                </button>
                            </div>
                        ) : (
                            <div key={currentExerciseIndex} className="w-full flex flex-col items-center animate-slide-up-fade">
                                <div className="w-full aspect-video bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden mb-6 relative shadow-inner">
                                    {currentExercise && (
                                        <img 
                                            key={currentExercise.gifUrl} // Key forces re-render to restart GIF animation
                                            src={currentExercise.gifUrl} 
                                            alt={currentExercise.title} 
                                            className="w-full h-full object-contain"
                                        />
                                    )}
                                    <div className={getTimerClasses(timeLeft)}>
                                        {timeLeft}s
                                    </div>
                                </div>
                                
                                <h2 className="text-2xl font-bold text-orange-500 mb-2">{currentExercise?.title}</h2>
                                <p className="text-gray-600 dark:text-gray-400 mb-6">{currentExercise?.description}</p>
                                
                                {/* Controls */}
                                <div className="flex items-center space-x-6">
                                    <button 
                                        onClick={() => setIsPaused(!isPaused)} 
                                        className="bg-indigo-500 text-white p-4 rounded-full hover:bg-indigo-600 shadow-lg transition-transform transform hover:scale-110 focus:outline-none focus:ring-4 focus:ring-indigo-300"
                                    >
                                        {isPaused ? (
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                                        ) : (
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                                        )}
                                    </button>
                                    <button 
                                        onClick={handleNextExercise} 
                                        className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-white p-4 rounded-full hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors focus:outline-none"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg>
                                    </button>
                                </div>
                                
                                {/* Progress Bar */}
                                <div className="w-full bg-gray-200 dark:bg-gray-700 h-2 rounded-full mt-8 overflow-hidden">
                                     <div 
                                        className="bg-orange-500 h-full transition-all duration-1000 linear"
                                        style={{ width: `${(timeLeft / (activePlan.exercises[currentExerciseIndex].duration)) * 100}%` }}
                                     ></div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <header className="text-center mb-8">
                <h1 className="text-3xl font-bold text-orange-500">{t('exerciseTitle')}</h1>
                <p className="text-md text-gray-500 dark:text-gray-400 mt-1">{t('exerciseDescription')}</p>
            </header>

            <div className="max-w-5xl mx-auto space-y-12">
                <section>
                    <h2 className="text-2xl font-bold text-center mb-6">{t('exerciseWorkoutPlans')}</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {workoutPlans.map((plan, index) => {
                            const totalDuration = plan.exercises.reduce((sum, ex) => sum + ex.duration, 0);
                            return (
                                <div 
                                    key={plan.id} 
                                    className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 relative overflow-hidden group hover:shadow-2xl transition-shadow duration-300 animate-slide-up-fade"
                                    style={{ animationDelay: `${index * 150}ms` }}
                                >
                                    <h3 className="font-bold text-xl mb-2 text-orange-600 dark:text-orange-400">{plan.title}</h3>
                                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">{plan.description}</p>
                                    <ul className="space-y-2 mb-6">
                                        {plan.exercises.map((workoutEx, index) => {
                                            const exerciseDetail = exercises.find(ex => ex.id === workoutEx.exerciseId);
                                            return (
                                                <li key={index} className="flex justify-between items-center text-sm p-2 rounded-md bg-gray-50 dark:bg-gray-700">
                                                    <span className="font-medium text-gray-800 dark:text-gray-200">{exerciseDetail?.title}</span>
                                                    <span className="text-gray-500 dark:text-gray-400">{t('exerciseSeconds', { seconds: workoutEx.duration })}</span>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                    <button 
                                        onClick={() => startWorkout(plan)}
                                        className="w-full bg-orange-500 text-white font-bold py-3 rounded-lg shadow hover:bg-orange-600 transition-colors flex items-center justify-center animate-pulse-soft"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                                        Start Workout
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </section>
                
                <section>
                    <h2 className="text-2xl font-bold text-center mb-6">{t('exerciseAllExercises')}</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {exercises.map((exercise, index) => (
                            <div
                                key={exercise.id}
                                className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden flex flex-col transform transition hover:scale-105 duration-300 group animate-slide-up-fade"
                                style={{ animationDelay: `${index * 50}ms` }}
                            >
                                <div className="bg-gray-200 dark:bg-gray-700 flex items-center justify-center h-48 overflow-hidden relative">
                                <img
                                        src={exercise.gifUrl}
                                        alt={`${exercise.title} animation`}
                                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                    />
                                </div>
                                <div className="p-4 flex-grow">
                                    <h3 className="font-bold text-lg mb-2 text-orange-600 dark:text-orange-400">{exercise.title}</h3>
                                    <p className="text-gray-700 dark:text-gray-300 text-sm">{exercise.description}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
            
            {activePlan && renderWorkoutPlayer()}
        </div>
    );
};

export default ExerciseView;
