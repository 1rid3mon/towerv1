package dev.lostsignal.passprobe;
import java.util.List;
import static dev.lostsignal.passprobe.PassReadout.State.*;
final class PassReadoutTest {
    private static void check(PassReadout.State got, PassReadout.State want) {
        if (got != want) throw new AssertionError(got + " != " + want);
    }
    public static void main(String[] args) {
        check(PassReadout.classify(List.of()), NONE);
        check(PassReadout.classify(List.of(PENDING)), PENDING);
        check(PassReadout.classify(List.of(UNKNOWN,PENDING)), UNKNOWN);
        check(PassReadout.classify(List.of(FOUND_UNVERIFIED)), FOUND_UNVERIFIED);
        check(PassReadout.classify(List.of(PENDING,FOUND_UNVERIFIED)), FOUND_UNVERIFIED);
        System.out.println("Pass readout cases: 5 passed");
    }
}
