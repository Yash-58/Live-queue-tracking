import { Appointment } from '../models/Appointment.js';
import { Doctor } from '../models/Doctor.js';

// @desc    Get live real-time queue tracking for department/doctor
// @route   GET /api/queue/live
// @access  Public
export const getLiveQueue = async (req, res) => {
  try {
    const { doctorId, departmentId, hospitalId } = req.query;

    const query = { status: { $in: ['Waiting', 'In Consultation'] } };
    if (doctorId) query.doctor = doctorId;
    if (departmentId) query.department = departmentId;
    if (hospitalId) query.hospital = hospitalId;

    const activeList = await Appointment.find(query).sort({ createdAt: 1 });

    const currentlyServing = activeList.find(a => a.status === 'In Consultation');
    const waitingQueue = activeList
      .filter(a => a.status === 'Waiting')
      .sort((a, b) => (a.priority === 'Emergency' ? -1 : b.priority === 'Emergency' ? 1 : 0));

    // Dynamic Smart Waiting Time Prediction
    const hour = new Date().getHours();
    const rushMultiplier = hour >= 9 && hour <= 13 ? 1.15 : hour >= 16 && hour <= 19 ? 1.1 : 0.95;
    let totalWeightedMins = 0;
    waitingQueue.forEach(item => {
      let base = item.priority === 'Emergency' ? 12 : item.priority === 'Senior Citizen' ? 9 : 8;
      if (item.checkInStatus !== 'Checked-In') base *= 0.9;
      totalWeightedMins += base;
    });
    const predictedWaitMins = Math.round(totalWeightedMins * rushMultiplier);

    res.json({
      success: true,
      data: {
        currentlyServing: currentlyServing
          ? {
              token: currentlyServing.tokenNumber,
              patientName: currentlyServing.patientName,
              doctorName: currentlyServing.doctorName,
              department: currentlyServing.departmentName
            }
          : { token: 'None', patientName: 'Waiting to start' },
        peopleAhead: waitingQueue.length,
        estimatedWaitTime: `${predictedWaitMins} mins`,
        predictedWaitRange: `${Math.max(0, Math.round(predictedWaitMins * 0.85))}–${Math.max(predictedWaitMins + 2, Math.round(predictedWaitMins * 1.18))} mins`,
        liveQueue: waitingQueue.map(item => ({
          token: item.tokenNumber,
          patientName: item.patientName,
          status: item.status,
          priority: item.priority,
          checkInStatus: item.checkInStatus || 'Not Arrived',
          qrCode: item.qrCode
        }))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
