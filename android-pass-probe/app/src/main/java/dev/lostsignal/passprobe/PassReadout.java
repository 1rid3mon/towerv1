package dev.lostsignal.passprobe;
import java.util.List;

/** Game access is never derived from these observations. */
final class PassReadout {
    static final String PRODUCT = "lost_signal_season_01_premium";
    enum State { NONE, PENDING, FOUND_UNVERIFIED, UNKNOWN }

    static State classify(List<State> observations) {
        if (observations.contains(State.FOUND_UNVERIFIED)) return State.FOUND_UNVERIFIED;
        if (observations.contains(State.UNKNOWN)) return State.UNKNOWN;
        if (observations.contains(State.PENDING)) return State.PENDING;
        return State.NONE;
    }
}
