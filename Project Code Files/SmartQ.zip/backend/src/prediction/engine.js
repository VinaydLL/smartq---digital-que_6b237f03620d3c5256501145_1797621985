/**
 * AI-Powered Dynamic Queue Estimation Engine (AI-SmartQ-v1.2)
 * Ported directly from backend/app/prediction/engine.py
 */
class SmartQPredictionEngine {
  constructor() {
    this.peakHourFactors = {
      8: 1.05,
      9: 1.20,
      10: 1.25,
      11: 1.25,
      12: 1.15,
      13: 1.00,
      14: 1.10,
      15: 1.15,
      16: 1.05
    };
  }

  predictWaitTime({
    tokenNumber,
    peopleAhead,
    baseAvgServiceMinutes = 4.0,
    activeCounters = 1,
    recentDurationsSeconds = [],
    recentServesLastHour = 0,
    currentHour = new Date().getHours()
  }) {
    if (peopleAhead <= 0) {
      return {
        token: tokenNumber,
        people_ahead: 0,
        estimated_wait_minutes: 0,
        confidence: 0.95,
        active_counters: Math.max(1, activeCounters),
        avg_service_time: Number(baseAvgServiceMinutes.toFixed(1)),
        queue_velocity: '0.0 patients/min',
        engine_version: 'AI-SmartQ-v1.2',
        calculated_at: new Date().toISOString()
      };
    }

    let blendedServiceTime = baseAvgServiceMinutes;
    let sampleSize = 0;

    if (Array.isArray(recentDurationsSeconds) && recentDurationsSeconds.length > 0) {
      const recentMinutes = recentDurationsSeconds.slice(-20).map((s) => s / 60.0);
      const observedAvg = recentMinutes.reduce((acc, v) => acc + v, 0) / recentMinutes.length;
      blendedServiceTime = 0.7 * observedAvg + 0.3 * baseAvgServiceMinutes;
      sampleSize = recentMinutes.length;
    }

    const effectiveCounters = Math.max(1, activeCounters);
    const efficiency =
      effectiveCounters === 1 ? 1.0 : 1.0 - 0.04 * Math.min(effectiveCounters - 1, 5);
    const concurrentProcessingCapacity = effectiveCounters * efficiency;

    const timeFactor = this.peakHourFactors[currentHour] ?? 1.0;

    let velocityPatientsPerMin = 0.0;
    let rawWaitMinutes = 0.0;

    if (recentServesLastHour > 0) {
      velocityPatientsPerMin = recentServesLastHour / 60.0;
      const velocityAdjustedTime =
        velocityPatientsPerMin > 0
          ? peopleAhead / velocityPatientsPerMin
          : (peopleAhead * blendedServiceTime) / concurrentProcessingCapacity;
      rawWaitMinutes =
        0.5 * ((peopleAhead * blendedServiceTime * timeFactor) / concurrentProcessingCapacity) +
        0.5 * velocityAdjustedTime;
    } else {
      rawWaitMinutes = (peopleAhead * blendedServiceTime * timeFactor) / concurrentProcessingCapacity;
      velocityPatientsPerMin =
        blendedServiceTime > 0 ? concurrentProcessingCapacity / blendedServiceTime : 0.25;
    }

    const estimatedWait = Math.max(1, Math.ceil(rawWaitMinutes));

    let confidence = 0.82;
    if (activeCounters <= 0) {
      confidence = 0.45;
    } else if (activeCounters >= 1) {
      if (sampleSize >= 10) {
        confidence += 0.08;
      } else if (sampleSize >= 3) {
        confidence += 0.04;
      }

      if (peopleAhead > 30) {
        confidence -= 0.07;
      } else if (peopleAhead <= 5) {
        confidence += 0.05;
      }
    }

    confidence = Number(Math.max(0.5, Math.min(0.95, confidence)).toFixed(2));

    return {
      token: tokenNumber,
      people_ahead: peopleAhead,
      estimated_wait_minutes: estimatedWait,
      confidence,
      active_counters: effectiveCounters,
      avg_service_time: Number(blendedServiceTime.toFixed(1)),
      queue_velocity: `${Number(velocityPatientsPerMin.toFixed(2))} patients/min`,
      engine_version: 'AI-SmartQ-v1.2',
      calculated_at: new Date().toISOString()
    };
  }
}

export const predictionEngine = new SmartQPredictionEngine();

